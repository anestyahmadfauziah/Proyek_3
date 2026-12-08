import { supabase } from "../lib/supabaseClient";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80";

function getImageUrl(imagePath) {
  if (!imagePath) return FALLBACK_IMAGE;

  let path = String(imagePath).trim();
  if (!path) return FALLBACK_IMAGE;
  path = path.replace(/\\/g, "/");

  if (/^https?:\/\//i.test(path)) return path;

  path = path.replace(/^\.\/+/, "").replace(/^\/+/, "");
  if (path.startsWith("public/")) path = path.substring(7);
  if (path.startsWith("image/ingredients/")) return `/${path}`;
  if (path.startsWith("ingredients/")) return `/image/${path}`;
  if (!path.includes("/")) return `/image/ingredients/${path}`;

  const index = path.indexOf("ingredients/");
  if (index !== -1) {
    const namaFile = path.substring(index + "ingredients/".length);
    if (namaFile) return `/image/ingredients/${namaFile}`;
  }

  return `/${path}`;
}

function formatTanggal(tanggal) {
  if (!tanggal) return "-";
  const bagian = tanggal.split("-");
  if (bagian.length !== 3) return tanggal;
  const [tahun, bulan, hari] = bagian;
  return `${hari}/${bulan}/${tahun}`;
}

function tentukanStatus(tanggalKadaluarsa) {
  if (!tanggalKadaluarsa) return { status: "Aman", type: "aman" };

  const sekarang = new Date();
  const hariIni = new Date(
    sekarang.getFullYear(),
    sekarang.getMonth(),
    sekarang.getDate()
  );
  const bagian = tanggalKadaluarsa.split("-");
  if (bagian.length !== 3) return { status: "Aman", type: "aman" };

  const [tahun, bulan, hari] = bagian;
  const tanggalExpired = new Date(Number(tahun), Number(bulan) - 1, Number(hari));
  const selisihHari = Math.ceil(
    (tanggalExpired.getTime() - hariIni.getTime()) / (1000 * 60 * 60 * 24)
  );

  if (selisihHari < 0) return { status: "Kedaluwarsa", type: "prioritas" };
  if (selisihHari <= 3) return { status: "Perlu diolah", type: "prioritas" };
  return { status: "Aman", type: "aman" };
}

function formatJumlah(jumlah, satuan) {
  if (jumlah === null || jumlah === undefined) return `0 ${satuan || ""}`.trim();
  const angka = Number(jumlah);
  if (Number.isNaN(angka)) return `${jumlah} ${satuan || ""}`.trim();
  const jumlahTampil = Number.isInteger(angka)
    ? angka
    : angka.toLocaleString("id-ID", { maximumFractionDigits: 2 });
  return `${jumlahTampil} ${satuan || ""}`.trim();
}

// Mengambil stok milik pengguna yang sedang login.
export const getStok = async () => {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw userError;
  if (!user) throw new Error("Silakan login terlebih dahulu.");

  const { data: stokData, error: stokError } = await supabase
    .from("stok")
    .select(`
      id,
      user_id,
      bahan_pangan_id,
      jumlah,
      satuan,
      tanggal_masuk,
      tanggal_kadaluarsa,
      created_at,
      status
    `)
    .eq("user_id", user.id)
    .order("tanggal_kadaluarsa", {
      ascending: true,
      nullsFirst: false,
    });

  if (stokError) throw stokError;
  if (!stokData || stokData.length === 0) return [];

  const bahanIds = [...new Set(stokData.map((item) => item.bahan_pangan_id).filter(Boolean))];
  let bahanData = [];

  if (bahanIds.length > 0) {
    const { data, error } = await supabase
      .from("ingredients_master")
      .select("id, name, category_id, image_path")
      .in("id", bahanIds);
    if (error) throw error;
    bahanData = data || [];
  }

  const categoryIds = [...new Set(bahanData.map((item) => item.category_id).filter(Boolean))];
  let kategoriData = [];

  if (categoryIds.length > 0) {
    const { data, error } = await supabase
      .from("ingredient_categories")
      .select("id, name")
      .in("id", categoryIds);
    if (error) throw error;
    kategoriData = data || [];
  }

  const bahanMap = new Map(bahanData.map((bahan) => [bahan.id, bahan]));
  const kategoriMap = new Map(kategoriData.map((kategori) => [kategori.id, kategori.name]));

  return stokData.map((item) => {
    const bahan = bahanMap.get(item.bahan_pangan_id);
    const namaKategori = bahan?.category_id
      ? kategoriMap.get(bahan.category_id)
      : null;
    const statusInfo = tentukanStatus(item.tanggal_kadaluarsa);

    return {
      id: item.id,
      nama: bahan?.name || `Bahan #${item.bahan_pangan_id}`,
      jumlah: formatJumlah(item.jumlah, item.satuan),
      kategori: namaKategori || "Lainnya",
      tanggal: formatTanggal(item.tanggal_kadaluarsa),
      tanggalBeli: formatTanggal(item.tanggal_masuk),
      harga: "",
      status:
        item.status === "kedaluwarsa" || statusInfo.status === "Kedaluwarsa"
          ? "Kedaluwarsa"
          : statusInfo.status,
      statusDatabase: item.status || "aktif",
      type: statusInfo.type,
      tanggalKadaluarsa: item.tanggal_kadaluarsa,
      image: getImageUrl(bahan?.image_path),
      imagePath: bahan?.image_path || null,
    };
  });
};

// Menambahkan stok. User ID diambil dari sesi Supabase, bukan dari input halaman.
export const tambahStok = async ({
  bahan_pangan_id,
  jumlah,
  satuan,
  tanggal_masuk,
  tanggal_kadaluarsa,
}) => {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw userError;
  if (!user) throw new Error("Silakan login terlebih dahulu.");

  // Pertahankan pemeriksaan profil public.users yang sebelumnya dilakukan
  // oleh TambahBahanModal sebelum data stok disimpan.
  const { data: userRows, error: profileError } = await supabase
    .from("users")
    .select("id, email")
    .eq("id", user.id);

  if (profileError) {
    throw new Error(`Gagal membaca profil: ${profileError.message}`);
  }

  if (!userRows || userRows.length === 0) {
    throw new Error(
      "Profil tidak terbaca. Periksa RLS atau koneksi Supabase."
    );
  }

  const dataStok = {
    user_id: user.id,
    bahan_pangan_id,
    jumlah: Number(jumlah),
    satuan,
    tanggal_masuk,
    tanggal_kadaluarsa,
  };

  const { data, error } = await supabase
    .from("stok")
    .insert(dataStok)
    .select()
    .single();

  if (error) throw error;
  return data;
};

// Menghapus stok milik pengguna yang sedang login.
export const hapusStok = async (id) => {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw userError;
  if (!user) throw new Error("Silakan login terlebih dahulu.");

  const { error } = await supabase
    .from("stok")
    .delete()
    .eq("id", id)
    .eq("user_id", user.id);

  if (error) throw error;
  return true;
};

import { supabase } from "../lib/supabaseClient";

// Mengubah path gambar bahan menjadi URL yang dapat ditampilkan.
function getImageUrl(imagePath) {
  if (!imagePath) {
    return "https://placehold.co/300x300?text=No+Image";
  }

  if (
    imagePath.startsWith("http://") ||
    imagePath.startsWith("https://")
  ) {
    return imagePath;
  }

  if (imagePath.startsWith("/")) {
    return imagePath;
  }

  if (imagePath.startsWith("image/")) {
    return `/${imagePath}`;
  }

  if (imagePath.startsWith("ingredients/")) {
    return `/${imagePath}`;
  }

  return imagePath;
}

// Format jumlah bahan beserta satuannya.
function formatJumlah(jumlah, satuan) {
  const angka = Number(jumlah);

  if (Number.isNaN(angka)) {
    return `${jumlah} ${satuan || ""}`.trim();
  }

  const jumlahFormatted = Number.isInteger(angka)
    ? angka
    : angka.toLocaleString("id-ID", {
        maximumFractionDigits: 2,
      });

  return `${jumlahFormatted} ${satuan || ""}`.trim();
}

// Menghitung selisih hari dari tanggal kedaluwarsa.
function hitungHariKedaluwarsa(tanggalKadaluarsa) {
  if (!tanggalKadaluarsa) return null;

  const hariIni = new Date();
  hariIni.setHours(0, 0, 0, 0);

  const tanggalExp = new Date(`${tanggalKadaluarsa}T00:00:00`);

  if (Number.isNaN(tanggalExp.getTime())) return null;

  return Math.ceil(
    (tanggalExp.getTime() - hariIni.getTime()) /
      (1000 * 60 * 60 * 24)
  );
}

// Membuat pesan berdasarkan tanggal kedaluwarsa.
function getPesanKedaluwarsa(tanggalKadaluarsa) {
  const selisih = hitungHariKedaluwarsa(tanggalKadaluarsa);

  if (selisih === null) {
    return "Periksa tanggal kedaluwarsa bahan.";
  }

  if (selisih < 0) {
    return "Bahan ini sudah melewati tanggal kedaluwarsa.";
  }

  if (selisih === 0) {
    return "Bahan ini kedaluwarsa hari ini.";
  }

  if (selisih === 1) {
    return "Bahan ini akan kedaluwarsa besok.";
  }

  return `Bahan ini akan kedaluwarsa dalam ${selisih} hari.`;
}

/**
 * Mengambil data stok milik user yang sedang login,
 * lalu membentuk aktivitas stok baru, kedaluwarsa,
 * dan pengingat stok yang telah tersimpan minimal 5 hari.
 */
export const getNotifikasi = async () => {
  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError) throw userError;

  if (!user) return [];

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
    .order("created_at", { ascending: false });

  if (stokError) throw stokError;

  if (!stokData || stokData.length === 0) return [];

  const bahanIds = [
    ...new Set(
      stokData
        .map((item) => item.bahan_pangan_id)
        .filter(Boolean)
    ),
  ];

  let ingredientsData = [];

  if (bahanIds.length > 0) {
    const { data, error } = await supabase
      .from("ingredients_master")
      .select("id, name, image_path")
      .in("id", bahanIds);

    if (error) throw error;

    ingredientsData = data || [];
  }

  const bahanMap = new Map(
    ingredientsData.map((item) => [item.id, item])
  );

  const aktivitas = [];

  stokData.forEach((stok) => {
    const bahanMaster = bahanMap.get(stok.bahan_pangan_id);

    const nama = bahanMaster?.name || "Bahan Tidak Diketahui";
    const image = getImageUrl(bahanMaster?.image_path);
    const jumlah = formatJumlah(stok.jumlah, stok.satuan);

    // 1. Aktivitas stok baru.
    if (stok.created_at) {
      aktivitas.push({
        id: `stok-${stok.id}`,
        tipe: "stok_baru",
        judul: "Stok Baru Ditambahkan",
        nama,
        pesan: `${nama} berhasil ditambahkan ke stok kulkas.`,
        jumlah,
        image,
        waktu: stok.created_at,
        timestamp: new Date(stok.created_at).getTime(),
      });
    }

    // 2. Pengingat kedaluwarsa.
    const selisihHari = hitungHariKedaluwarsa(
      stok.tanggal_kadaluarsa
    );

    const sudahKedaluwarsa =
      stok.status === "kedaluwarsa" ||
      (selisihHari !== null && selisihHari < 0);

    if (
      sudahKedaluwarsa ||
      (selisihHari !== null && selisihHari >= 0 && selisihHari <= 3)
    ) {
      aktivitas.push({
        id: `exp-${stok.id}`,
        tipe: "kedaluwarsa",
        judul: sudahKedaluwarsa
          ? "Bahan Dikeluarkan dari Stok Aktif"
          : "Pengingat Kedaluwarsa",
        nama,
        pesan: sudahKedaluwarsa
          ? `${nama} (${jumlah}) sudah kedaluwarsa pada ${stok.tanggal_kadaluarsa} dan dipindahkan ke Riwayat Bahan.`
          : getPesanKedaluwarsa(stok.tanggal_kadaluarsa),
        jumlah,
        image,
        waktu: stok.tanggal_kadaluarsa,
        timestamp: new Date(
          `${stok.tanggal_kadaluarsa}T00:00:00`
        ).getTime(),
        tanggalKadaluarsa: stok.tanggal_kadaluarsa,
      });
    }

    // 3. Pengingat stok yang sudah tersimpan minimal 5 hari.
    if (!sudahKedaluwarsa && stok.tanggal_masuk) {
      const tanggalMasuk = new Date(
        `${stok.tanggal_masuk}T00:00:00`
      );

      const hariIni = new Date();

      const umurStok = Math.floor(
        (hariIni.getTime() - tanggalMasuk.getTime()) /
          (1000 * 60 * 60 * 24)
      );

      if (umurStok >= 5) {
        aktivitas.push({
          id: `lama-${stok.id}`,
          tipe: "pengingat",
          judul: "Pengingat Stok",
          nama,
          pesan: `${nama} sudah tersimpan selama ${umurStok} hari. Pertimbangkan untuk mengolahnya.`,
          jumlah,
          image,
          waktu: stok.tanggal_masuk,
          timestamp: tanggalMasuk.getTime(),
        });
      }
    }
  });

  aktivitas.sort((a, b) => b.timestamp - a.timestamp);

  return aktivitas.slice(0, 20);
};

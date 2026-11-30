import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import { CookingPot, Utensils } from "lucide-react";

const kelompokMenu = [
  "Semua",
  "Ibu Hamil",
  "Ibu Menyusui",
  "Balita",
  "Umum",
];

function getImageUrl(imagePath) {
  if (!imagePath) return "";

  const cleanPath = imagePath.trim().replace(/\\/g, "/");

  if (cleanPath.startsWith("http://") || cleanPath.startsWith("https://")) {
    return cleanPath;
  }

  if (cleanPath.startsWith("/image/")) return cleanPath;
  if (cleanPath.startsWith("image/")) return `/${cleanPath}`;

  if (cleanPath.startsWith("ingredients/")) {
    return `/image/${cleanPath}`;
  }

  if (!cleanPath.includes("/") && /\.(jpg|jpeg|png|webp)$/i.test(cleanPath)) {
    return `/image/ingredients/${cleanPath}`;
  }

  return `/${cleanPath.replace(/^\/+/, "")}`;
}

export default function MenuSehat() {
  const [menuDatabase, setMenuDatabase] = useState([]);
  const [loadingMenuDatabase, setLoadingMenuDatabase] = useState(true);
  const [errorMenuDatabase, setErrorMenuDatabase] = useState("");
  const [kelompokMenuTerpilih, setKelompokMenuTerpilih] =
    useState("Semua");

  useEffect(() => {
    let aktif = true;

    async function ambilMenuDariSupabase() {
      setLoadingMenuDatabase(true);
      setErrorMenuDatabase("");

      try {
        const { data, error } = await supabase
          .from("menu")
          .select("*")
          .order("nama", { ascending: true });

        if (error) throw error;

        if (aktif) setMenuDatabase(data || []);
      } catch (error) {
        console.error("Gagal mengambil menu:", error);

        if (aktif) {
          setErrorMenuDatabase(
            error?.message || "Gagal mengambil data menu."
          );
          setMenuDatabase([]);
        }
      } finally {
        if (aktif) setLoadingMenuDatabase(false);
      }
    }

    ambilMenuDariSupabase();

    return () => {
      aktif = false;
    };
  }, []);

  const menuTerfilter =
    kelompokMenuTerpilih === "Semua"
      ? menuDatabase
      : menuDatabase.filter(
          (item) =>
            (item.kelompok || "").trim().toLowerCase() ===
            kelompokMenuTerpilih.trim().toLowerCase()
        );

  // Batasi tampilan menjadi maksimal 4 menu agar desktop cukup satu baris.
  const menuDitampilkan = menuTerfilter.slice(0, 4);

  return (
    <section className="mt-6 rounded-3xl border border-white bg-white/90 p-4 shadow-[0_8px_28px_rgba(35,101,45,0.08)] sm:mt-7 sm:p-6">
      {/* HEADER */}
      <div className="mb-5 flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#23652d] to-[#39964b] text-white shadow-md">
          <CookingPot size={19} />
        </div>

        <div className="min-w-0 flex-1">
          <h2 className="text-base font-extrabold tracking-tight text-[#202833] sm:text-lg">
            Menu Sehat Dapur Cerdas
          </h2>

          <p className="mt-1 text-xs leading-relaxed text-slate-600 sm:text-sm">
            Daftar menu yang tersimpan di database Supabase.
          </p>
        </div>
      </div>

      {/* LOADING */}
      {loadingMenuDatabase ? (
        <div className="py-12 text-center text-sm text-[#23652d]">
          Memuat menu dari Supabase...
        </div>
      ) : errorMenuDatabase ? (
        <div className="rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-600">
          <p className="font-semibold">
            Menu gagal dimuat dari Supabase.
          </p>

          <p className="mt-1 break-words">{errorMenuDatabase}</p>

          <p className="mt-2 text-xs">
            Periksa URL Supabase dan izin SELECT/RLS pada tabel public.menu.
          </p>
        </div>
      ) : (
        <>
          <p className="mb-4 text-sm text-slate-500">
            Menampilkan {menuDitampilkan.length} dari {menuTerfilter.length} menu
          </p>

          {/* MENU KOSONG */}
          {menuDitampilkan.length === 0 ? (
            <div className="rounded-2xl border border-[#dce9dc] bg-white p-8 text-center">
              <Utensils
                size={34}
                className="mx-auto mb-3 text-[#8caf8c]"
              />

              <p className="font-semibold text-slate-700">
                Belum ada menu
              </p>

              <p className="mt-1 text-sm text-slate-500">
                Belum ada data untuk kelompok menu ini di tabel menu.
              </p>
            </div>
          ) : (
            /* KARTU MENU */
            <div className="grid grid-cols-2 items-stretch gap-3 sm:gap-4 lg:grid-cols-4">
              {menuDitampilkan.map((item) => {
                const hasImage = Boolean(item.image_path?.trim());

                return (
                  <article
                    key={item.id}
                    className="min-w-0 overflow-hidden rounded-xl border border-[#dce9dc] bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                  >
                    {/* GAMBAR */}
                    <div className="flex h-24 w-full items-center justify-center overflow-hidden bg-[#e8f3e8] sm:h-28 lg:h-32">
                      {hasImage ? (
                        <img
                          src={getImageUrl(item.image_path)}
                          alt={item.nama || "Gambar menu"}
                          className="h-full w-full object-cover"
                          onError={(event) => {
                            event.currentTarget.style.display = "none";
                            event.currentTarget.nextElementSibling?.classList.remove(
                              "hidden"
                            );
                          }}
                        />
                      ) : null}

                      <div
                        className={`flex h-full w-full items-center justify-center ${
                          hasImage ? "hidden" : ""
                        }`}
                      >
                        <Utensils
                          size={28}
                          className="text-[#8caf8c]"
                        />
                      </div>
                    </div>

                    {/* INFORMASI MENU */}
                    <div className="p-2.5 sm:p-3">
                      <span className="inline-block max-w-full truncate rounded-full bg-[#e8f3e8] px-2 py-1 text-[9px] font-semibold text-[#23652d] sm:text-[10px]">
                        {item.kelompok || "Umum"}
                      </span>

                      <h3 className="mt-2 line-clamp-2 min-h-9 text-xs font-extrabold leading-snug text-[#202833] sm:text-sm">
                        {item.nama || "Menu tanpa nama"}
                      </h3>

                      <p className="mt-1 line-clamp-2 min-h-8 text-[10px] leading-relaxed text-slate-500 sm:text-[11px]">
                        {item.deskripsi || "Menu sehat untuk keluarga."}
                      </p>

                      {/* KALORI DAN PORSI */}
                      <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[9px] text-slate-600 sm:text-[10px]">
                        <span className="rounded-full bg-orange-50 px-2 py-1">
                          {item.kalori ?? "-"} kkal
                        </span>

                        <span className="rounded-full bg-green-50 px-2 py-1">
                          {item.porsi ?? "-"} porsi
                        </span>
                      </div>

                      {/* KANDUNGAN GIZI */}
                      <div className="mt-2.5 rounded-lg bg-[#f5f9f5] p-2">
                        <p className="mb-1.5 text-[10px] font-bold text-[#23652d]">
                          Kandungan Gizi
                        </p>

                        <div className="grid grid-cols-3 gap-1 text-center">
                          <div>
                            <p className="text-[9px] text-slate-500">
                              Protein
                            </p>
                            <p className="text-[10px] font-semibold text-slate-700">
                              {item.protein ?? "-"} g
                            </p>
                          </div>

                          <div>
                            <p className="text-[9px] text-slate-500">
                              Lemak
                            </p>
                            <p className="text-[10px] font-semibold text-slate-700">
                              {item.lemak ?? "-"} g
                            </p>
                          </div>

                          <div>
                            <p className="text-[9px] text-slate-500">
                              Karbo
                            </p>
                            <p className="text-[10px] font-semibold text-slate-700">
                              {item.karbohidrat ?? "-"} g
                            </p>
                          </div>
                        </div>
                      </div>

                      {/* SASARAN DETAIL */}
                      {item.sasaran_detail && (
                        <p className="mt-2 line-clamp-2 text-[10px] text-slate-500">
                          Sasaran: {item.sasaran_detail}
                        </p>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </>
      )}
    </section>
  );
}
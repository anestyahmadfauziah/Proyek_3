import { supabase } from "../lib/supabaseClient";

/**
 * Semua komunikasi dengan Supabase untuk halaman Nutrisi diletakkan di sini.
 * Komponen Nutrisi.jsx cukup memanggil fungsi-fungsi service ini.
 */

export async function getCurrentUser() {
  const { data, error } = await supabase.auth.getUser();
  if (error) throw error;
  return data?.user || null;
}

export async function getMaternalProfile(userId) {
  const { data, error } = await supabase
    .from("maternal_profiles")
    .select("id, user_id, nama_ibu")
    .eq("user_id", userId)
    .maybeSingle();

  if (error) throw error;
  return data || null;
}

export async function getPregnancies(motherId) {
  if (!motherId) return [];

  const { data, error } = await supabase
    .from("pregnancies")
    .select("id, mother_id, hpht, hpl, tanggal_persalinan, status, created_at")
    .eq("mother_id", motherId)
    .order("created_at", { ascending: false });

  if (error) throw error;
  return data || [];
}

export async function getChildrenProfiles(userId) {
  const { data, error } = await supabase
    .from("children_profiles")
    .select(
      "id, user_id, nama, jenis_kelamin, tanggal_lahir, hpht, hpl, pregnancy_id, created_at"
    )
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error) throw error;
  return data || [];
}

export async function getPregnancyById(pregnancyId) {
  if (!pregnancyId) return null;

  const { data, error } = await supabase
    .from("pregnancies")
    .select("id, hpht, hpl, tanggal_persalinan, status")
    .eq("id", pregnancyId)
    .maybeSingle();

  if (error) throw error;
  return data || null;
}

export async function getFoodLogs({
  idRelasi,
  mode = "anak",
  tanggalMulai,
  tanggalAkhir,
}) {
  if (!idRelasi) return [];

  const tabel = mode !== "anak" ? "maternal_food_logs" : "food_logs";
  const kolomRelasi = mode !== "anak" ? "pregnancy_id" : "child_id";
  const kolomSelect =
    mode !== "anak"
      ? "id, pregnancy_id, nama_makanan, tanggal_konsumsi, waktu_makan, porsi, kalori_kcal, protein_g, karbohidrat_g, lemak_g, serat_g, created_at"
      : "id, child_id, nama_makanan, tanggal_konsumsi, waktu_makan, porsi, kalori_kcal, protein_g, karbohidrat_g, lemak_g, serat_g, created_at";

  const { data, error } = await supabase
    .from(tabel)
    .select(kolomSelect)
    .eq(kolomRelasi, idRelasi)
    .gte("tanggal_konsumsi", tanggalMulai)
    .lte("tanggal_konsumsi", tanggalAkhir)
    .order("tanggal_konsumsi", { ascending: true });

  if (error) throw error;
  return data || [];
}

export function onAuthStateChange(callback) {
  return supabase.auth.onAuthStateChange(callback);
}

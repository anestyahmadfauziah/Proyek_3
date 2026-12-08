import { supabase } from "../lib/supabaseClient";

// -------------------- AUTENTIKASI --------------------
export const getCurrentUser = () => supabase.auth.getUser();

export const getSessionAccessToken = async () => {
  const { data, error } = await supabase.auth.getSession();
  if (error) throw error;
  return data?.session?.access_token || null;
};

// -------------------- MEMBACA DATA --------------------
export const getMaternalProfiles = (userId) =>
  supabase
    .from("maternal_profiles")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

export const getPregnancies = (motherId) =>
  supabase
    .from("pregnancies")
    .select("*")
    .eq("mother_id", motherId)
    .order("created_at", { ascending: false });

export const getChildrenProfiles = (userId) =>
  supabase
    .from("children_profiles")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

export const getGrowthRecords = (childId) =>
  supabase
    .from("growth_records")
    .select("*")
    .eq("child_id", childId)
    .order("tanggal_pengukuran", { ascending: false })
    .order("created_at", { ascending: false });

// -------------------- ANALISIS WHO MELALUI BACKEND --------------------
export const analyzeGrowthRecord = ({
  apiUrl,
  token,
  child,
  record,
  posisiPengukuran,
}) =>
  fetch(`${apiUrl}/api/pertumbuhan/analisis`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify({
      child_id: child.id,
      jenis_kelamin: child.jenis_kelamin,
      tanggal_lahir: child.tanggal_lahir,
      tanggal_pengukuran: record.tanggal_pengukuran,
      berat_kg: record.berat_kg,
      panjang_tinggi_cm: record.panjang_tinggi_cm,
      lingkar_kepala_cm: record.lingkar_kepala_cm,
      posisi_pengukuran: posisiPengukuran,
    }),
  });

// -------------------- MENYIMPAN DATA --------------------
export const saveMaternalProfile = ({ userId, motherId, namaIbu }) => {
  if (motherId) {
    return supabase
      .from("maternal_profiles")
      .update({
        nama_ibu: namaIbu,
        updated_at: new Date().toISOString(),
      })
      .eq("id", motherId)
      .eq("user_id", userId)
      .select()
      .single();
  }

  return supabase
    .from("maternal_profiles")
    .insert({
      user_id: userId,
      nama_ibu: namaIbu,
    })
    .select()
    .single();
};

export const savePregnancy = ({ motherId, hpht, hpl, catatan }) =>
  supabase
    .from("pregnancies")
    .insert({
      mother_id: motherId,
      hpht,
      hpl,
      catatan,
    })
    .select()
    .single();

export const saveChildProfile = ({ userId, pregnancy, formLahir }) =>
  supabase
    .from("children_profiles")
    .insert({
      user_id: userId,
      pregnancy_id: pregnancy.id,
      nama: formLahir.nama.trim(),
      tanggal_lahir: formLahir.tanggal_persalinan,
      jenis_kelamin: formLahir.jenis_kelamin,
      hpht: pregnancy.hpht,
      hpl: pregnancy.hpl,
      berat_lahir_kg:
        formLahir.berat_lahir_kg === ""
          ? null
          : Number(formLahir.berat_lahir_kg),
      panjang_lahir_cm:
        formLahir.panjang_lahir_cm === ""
          ? null
          : Number(formLahir.panjang_lahir_cm),
    })
    .select()
    .single();

export const updatePregnancyAfterBirth = (pregnancyId, tanggalPersalinan) =>
  supabase
    .from("pregnancies")
    .update({
      status: "lahir",
      tanggal_persalinan: tanggalPersalinan,
      updated_at: new Date().toISOString(),
    })
    .eq("id", pregnancyId);

export const deleteChildProfile = (childId, userId) =>
  supabase
    .from("children_profiles")
    .delete()
    .eq("id", childId)
    .eq("user_id", userId);

export const saveGrowthRecord = ({ childId, formGrowth }) =>
  supabase
    .from("growth_records")
    .insert({
      child_id: childId,
      tanggal_pengukuran: formGrowth.tanggal_pengukuran,
      berat_kg:
        formGrowth.berat_kg === "" ? null : Number(formGrowth.berat_kg),
      panjang_tinggi_cm:
        formGrowth.panjang_tinggi_cm === ""
          ? null
          : Number(formGrowth.panjang_tinggi_cm),
      lingkar_kepala_cm:
        formGrowth.lingkar_kepala_cm === ""
          ? null
          : Number(formGrowth.lingkar_kepala_cm),
      catatan: formGrowth.catatan.trim() || null,
    });

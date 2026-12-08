import { supabase } from "../lib/supabaseClient";

// Mengambil akun yang sedang login.
export const getCurrentUser = () => supabase.auth.getUser();

// Mengambil data profil dari tabel users.
export const getUserProfile = (userId) =>
  supabase
    .from("users")
    .select("id, nama, email, foto_profil")
    .eq("id", userId)
    .maybeSingle();

// Memantau perubahan status login.
export const onAuthStateChange = (callback) =>
  supabase.auth.onAuthStateChange(callback);

// Memperbarui foto profil.
export const updateProfilePhoto = (userId, fotoBase64) =>
  supabase
    .from("users")
    .update({
      foto_profil: fotoBase64,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

// Keluar dari akun.
export const signOutUser = () => supabase.auth.signOut();

// Memperbarui nama pada metadata akun Supabase Auth.
export const updateDisplayName = (nama, metadata = {}) =>
  supabase.auth.updateUser({
    data: { ...metadata, nama },
  });

// Memperbarui nama pada tabel users.
export const updateProfileName = (userId, nama) =>
  supabase
    .from("users")
    .update({
      nama,
      updated_at: new Date().toISOString(),
    })
    .eq("id", userId);

// Mengganti kata sandi akun.
export const updatePassword = (password) =>
  supabase.auth.updateUser({ password });

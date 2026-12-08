import { supabase } from "../lib/supabaseClient";

/**
 * Mengambil seluruh menu sehat dari tabel menu.
 * Pengurutan berdasarkan nama dilakukan di database.
 */
export const getMenu = async () => {
  const { data, error } = await supabase
    .from("menu")
    .select("*")
    .order("nama", { ascending: true });

  if (error) throw error;

  return data || [];
};

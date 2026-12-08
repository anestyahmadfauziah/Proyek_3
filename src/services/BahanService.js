import { supabase } from "../lib/supabaseClient";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=300&q=80";

const getImageUrl = (imagePath) => {
  if (!imagePath) return FALLBACK_IMAGE;

  let path = String(imagePath).trim();
  if (!path) return FALLBACK_IMAGE;

  path = path.replace(/\\/g, "/");

  if (/^https?:\/\//i.test(path)) return path;

  path = path.replace(/^\.\//, "").replace(/^\/+/, "");

  if (path.startsWith("public/")) {
    path = path.slice("public/".length);
  }

  if (path.startsWith("image/ingredients/")) return `/${path}`;
  if (path.startsWith("ingredients/")) return `/image/${path}`;
  if (!path.includes("/")) return `/image/ingredients/${path}`;

  const index = path.indexOf("ingredients/");
  if (index !== -1) return `/image/${path.slice(index)}`;

  return `/${path}`;
};

// Mengambil kategori dan master bahan untuk halaman Tambah Bahan.
export const getDataBahan = async () => {
  const { data: kategori, error: kategoriError } = await supabase
    .from("ingredient_categories")
    .select("id, name")
    .order("id", { ascending: true });

  if (kategoriError) throw kategoriError;

  const { data: ingredients, error: ingredientsError } = await supabase
    .from("ingredients_master")
    .select(`
      id,
      category_id,
      name,
      default_unit,
      image_path,
      calories_per_100g,
      protein_g,
      fat_g,
      carbs_g,
      iron_mg,
      zinc_mg,
      vitamin_a_mcg,
      vitamin_c_mg
    `)
    .order("name", { ascending: true });

  if (ingredientsError) throw ingredientsError;

  const kategoriMap = new Map(
    (kategori || []).map((item) => [item.id, item.name])
  );

  const bahanData = (ingredients || []).map((item) => {
    const namaKategori = kategoriMap.get(item.category_id) || "Lainnya";

    return {
      id: item.id,
      nama: item.name,
      kategori: namaKategori,
      categoryId: item.category_id,
      defaultUnit: item.default_unit || "gram",
      image: getImageUrl(item.image_path),
      imagePath: item.image_path,
      deskripsi: `Informasi nutrisi ${item.name} per 100 gram.`,
      nutrisi: {
        kalori:
          item.calories_per_100g !== null && item.calories_per_100g !== undefined
            ? `${item.calories_per_100g} kkal`
            : "-",
        protein:
          item.protein_g !== null && item.protein_g !== undefined
            ? `${item.protein_g} g`
            : "-",
        lemak:
          item.fat_g !== null && item.fat_g !== undefined
            ? `${item.fat_g} g`
            : "-",
        karbohidrat:
          item.carbs_g !== null && item.carbs_g !== undefined
            ? `${item.carbs_g} g`
            : "-",
        serat: "-",
      },
      nutrisiRaw: {
        kalori: item.calories_per_100g,
        protein: item.protein_g,
        lemak: item.fat_g,
        karbohidrat: item.carbs_g,
        zatBesi: item.iron_mg,
        zinc: item.zinc_mg,
        vitaminA: item.vitamin_a_mcg,
        vitaminC: item.vitamin_c_mg,
      },
    };
  });

  return {
    bahanData,
    kategoriData: kategori || [],
  };
};

export type Product = {
  id: string;
  slug: string;
  name: string;
  price: number | null;
  affiliate_url: string;
  image_path: string | null;
  category_id: string | null;
  is_active: boolean;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ProductStatus = "aktif" | "segera" | "nonaktif" | "kedaluwarsa";

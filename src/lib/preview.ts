import { formatRupiah } from "./format";

export const PREVIEW_TITLE_MAX = 100;
export const PREVIEW_DESCRIPTION_MAX = 200;

type PreviewSource = {
  name: string;
  price: number | string | null;
  preview_title?: string | null;
  preview_description?: string | null;
};

/** Judul kartu preview: judul khusus kalau diisi, selain itu nama produk. */
export function previewTitle(p: PreviewSource): string {
  return p.preview_title?.trim() || p.name;
}

/** Deskripsi kartu preview: deskripsi khusus kalau diisi, selain itu teks harga. */
export function previewDescription(p: PreviewSource): string {
  const custom = p.preview_description?.trim();
  if (custom) return custom;
  const price = p.price === null || p.price === "" ? null : Number(p.price);
  return price !== null && Number.isFinite(price)
    ? `Harga ${formatRupiah(price)} — cek detailnya di sini`
    : "Cek detailnya di sini";
}

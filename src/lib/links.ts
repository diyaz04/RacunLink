export type ShareSource = "fb" | "wa";

/** URL dasar web (tanpa garis miring di akhir). */
export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
}

/** Host untuk ditampilkan di pratinjau kartu FB, mis. "RACUNLINK.MY.ID". */
export function siteHost(base: string = siteUrl()): string {
  try {
    return new URL(base).host.toUpperCase();
  } catch {
    return "";
  }
}

/**
 * Link share. `base` = domain utama (lihat getShareBase di lib/domains.ts);
 * default NEXT_PUBLIC_SITE_URL.
 */
export function shareUrl(slug: string, src?: ShareSource, base: string = siteUrl()): string {
  const url = `${base.replace(/\/+$/, "")}/p/${slug}`;
  return src ? `${url}?src=${src}` : url;
}

/**
 * URL publik gambar produk. Gambar baru disimpan di Cloudinary dan kolom image_path berisi
 * URL lengkapnya; path lama (tanpa https://) masih diarahkan ke bucket Supabase product-images.
 */
export function imageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  if (/^https:\/\//i.test(path)) return path;
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
  return `${base}/storage/v1/object/public/product-images/${path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

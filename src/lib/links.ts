export type ShareSource = "fb" | "wa";

/** URL dasar web (tanpa garis miring di akhir). */
export function siteUrl(): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000").replace(/\/+$/, "");
}

/** Host untuk ditampilkan di pratinjau kartu FB, mis. "RACUNLINK.MY.ID". */
export function siteHost(): string {
  try {
    return new URL(siteUrl()).host.toUpperCase();
  } catch {
    return "";
  }
}

export function shareUrl(slug: string, src?: ShareSource): string {
  const url = `${siteUrl()}/p/${slug}`;
  return src ? `${url}?src=${src}` : url;
}

/** URL publik gambar di bucket product-images. */
export function imageUrl(path: string | null | undefined): string | null {
  if (!path) return null;
  const base = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").replace(/\/+$/, "");
  return `${base}/storage/v1/object/public/product-images/${path
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

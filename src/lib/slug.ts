const ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";

/** "Sepatu Lari Pria!" → "sepatu-lari-pria" (maks 50 karakter). */
export function slugify(name: string): string {
  const base = name
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 50)
    .replace(/-+$/g, "");
  return base || "produk";
}

function randomSuffix(length = 4): string {
  const bytes = new Uint8Array(length);
  crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]).join("");
}

/** Slug final: nama + 4 karakter acak, mis. "sepatu-lari-pria-x7k2". */
export function generateSlug(name: string): string {
  return `${slugify(name)}-${randomSuffix()}`;
}

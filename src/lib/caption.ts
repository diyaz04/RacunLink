import { formatRupiah } from "./format";

export const PLACEHOLDERS = [
  { token: "{nama}", label: "Nama produk" },
  { token: "{harga}", label: "Harga" },
  { token: "{link}", label: "Link share" },
  { token: "{kategori}", label: "Kategori" },
] as const;

export type CaptionTemplate = { id: string; name: string; body: string; is_default: boolean };

export type CaptionData = {
  nama: string;
  harga: number | null;
  link: string;
  kategori?: string | null;
};

/**
 * Isi placeholder. Kalau harga/kategori kosong, diganti teks kosong lalu
 * spasi ganda & spasi sebelum tanda baca dirapikan (per baris, baris baru dipertahankan).
 */
export function renderCaption(body: string, data: CaptionData): string {
  const values: Record<string, string> = {
    nama: data.nama,
    harga: data.harga !== null && Number.isFinite(data.harga) ? formatRupiah(data.harga) : "",
    link: data.link,
    kategori: data.kategori?.trim() ?? "",
  };

  const filled = body.replace(/\{(nama|harga|link|kategori)\}/gi, (_, key: string) => values[key.toLowerCase()] ?? "");

  return filled
    .split("\n")
    .map((line) =>
      line
        .replace(/[ \t]{2,}/g, " ")
        .replace(/\( +/g, "(")
        .replace(/ +\)/g, ")")
        .replace(/ ?\(\)/g, "") // kurung kosong, mis. "({kategori})" tanpa kategori
        .replace(/ +([!?.,:;])/g, "$1")
        .trimEnd(),
    )
    .join("\n")
    .trim();
}

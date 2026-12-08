import type { Product, ProductStatus } from "./types";

const rupiah = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

/** 25000 → "Rp25.000" */
export function formatRupiah(value: number | null | undefined): string {
  if (value === null || value === undefined) return "";
  return `Rp${rupiah.format(value)}`;
}

export function productStatus(
  p: Pick<Product, "is_active" | "expires_at">,
  now: number = Date.now(),
): ProductStatus {
  if (!p.is_active) return "nonaktif";
  if (p.expires_at && new Date(p.expires_at).getTime() <= now) return "kedaluwarsa";
  return "aktif";
}

export const STATUS_LABEL: Record<ProductStatus, string> = {
  aktif: "Aktif",
  nonaktif: "Nonaktif",
  kedaluwarsa: "Kedaluwarsa",
};

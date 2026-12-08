import type { Product, ProductStatus } from "./types";

const rupiah = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 0 });

/** 25000 → "Rp25.000" */
export function formatRupiah(value: number | null | undefined): string {
  if (value === null || value === undefined) return "";
  return `Rp${rupiah.format(value)}`;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Status tampilan produk. "segera" = masih aktif tapi berakhir dalam 24 jam.
 * (Route /p/[slug] hanya membedakan berlaku / tidak berlaku.)
 */
export function productStatus(
  p: Pick<Product, "is_active" | "expires_at">,
  now: number = Date.now(),
): ProductStatus {
  if (!p.is_active) return "nonaktif";
  if (p.expires_at) {
    const exp = new Date(p.expires_at).getTime();
    if (exp <= now) return "kedaluwarsa";
    if (exp - now <= DAY_MS) return "segera";
  }
  return "aktif";
}

export const STATUS_LABEL: Record<ProductStatus, string> = {
  aktif: "Aktif",
  segera: "Berakhir dalam 24 jam",
  nonaktif: "Nonaktif",
  kedaluwarsa: "Kedaluwarsa",
};

// ---------------------------------------------------------------------
// Tanggal-jam WIB untuk input <input type="datetime-local">
// ---------------------------------------------------------------------

/** ISO/timestamptz → "YYYY-MM-DDTHH:mm" dalam WIB (untuk value input). */
export function toWibInputValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Jakarta",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(new Date(iso));
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}T${get("hour")}:${get("minute")}`;
}

/** "YYYY-MM-DDTHH:mm" (WIB) → ISO UTC, atau null kalau kosong/tidak valid. */
export function fromWibInputValue(value: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return null;
  const d = new Date(`${value}:00+07:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

const wibFmt = new Intl.DateTimeFormat("id-ID", {
  timeZone: "Asia/Jakarta",
  day: "numeric",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

/** "9 Des 2026, 20.00 WIB" */
export function formatWib(iso: string): string {
  return `${wibFmt.format(new Date(iso))} WIB`;
}

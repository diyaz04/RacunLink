import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

export type SourceCounts = { fb: number; wa: number; direct: number };
export type ProductStats = SourceCounts & { total: number; unique: number };

/** Supabase mengembalikan bigint sebagai string/number; samakan jadi number. */
const n = (v: unknown) => Number(v ?? 0) || 0;

/** Pesan khusus kalau fungsi statistik belum dibuat (002_stats.sql belum dijalankan). */
export function isMissingFunction(error: { code?: string; message?: string } | null): boolean {
  return Boolean(error && (error.code === "PGRST202" || error.code === "42883"));
}

/** Rekap 30 hari terakhir (WIB) per produk. */
export async function getStatsByProduct(supabase: SupabaseClient) {
  const { data, error } = await supabase.rpc("product_click_stats");
  const map = new Map<string, ProductStats>();
  for (const r of (data ?? []) as Record<string, unknown>[]) {
    map.set(String(r.product_id), {
      total: n(r.total),
      unique: n(r.unique_clicks),
      fb: n(r.fb),
      wa: n(r.wa),
      direct: n(r.direct),
    });
  }
  return { map, error };
}

export type ProductSummary = {
  total: number;
  unique: number;
  today: number;
  last30: number;
  fb30: number;
  wa30: number;
  direct30: number;
};

export async function getProductSummary(supabase: SupabaseClient, productId: string) {
  const { data, error } = await supabase.rpc("product_click_summary", { p_product_id: productId });
  const r = ((data ?? [])[0] ?? {}) as Record<string, unknown>;
  const summary: ProductSummary = {
    total: n(r.total),
    unique: n(r.unique_clicks),
    today: n(r.today),
    last30: n(r.last_30),
    fb30: n(r.fb_30),
    wa30: n(r.wa_30),
    direct30: n(r.direct_30),
  };
  return { summary, error };
}

export type DailyPoint = { day: string; total: number; unique: number };

export async function getProductDaily(supabase: SupabaseClient, productId: string) {
  const { data, error } = await supabase.rpc("product_daily_clicks", { p_product_id: productId });
  const points: DailyPoint[] = ((data ?? []) as Record<string, unknown>[]).map((r) => ({
    day: String(r.day),
    total: n(r.total),
    unique: n(r.unique_clicks),
  }));
  return { points, error };
}

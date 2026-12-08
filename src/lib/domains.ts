import "server-only";
import { cache } from "react";
import { requireAdmin } from "./auth";
import { siteUrl } from "./links";

export type DomainRow = { id: string; domain: string; is_primary: boolean };

/**
 * Basis URL link share = domain utama di tabel `domains`.
 * Kalau tabel kosong (atau gagal dibaca), pakai NEXT_PUBLIC_SITE_URL.
 */
export const getShareBase = cache(async (): Promise<string> => {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("domains").select("domain").eq("is_primary", true).maybeSingle();
  if (error) console.error("domain utama", error);
  return data?.domain ? `https://${data.domain}` : siteUrl();
});

import "server-only";
import { cache } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

/**
 * Data Access Layer: pastikan yang mengakses adalah admin.
 * Dipanggil di setiap halaman/aksi dashboard (jangan hanya mengandalkan proxy).
 * Harus dipanggil di dalam <Suspense> karena membaca cookie.
 */
export const requireAdmin = cache(async () => {
  // Tandai sebagai kerja per-request: Supabase membaca waktu (Date.now) saat cek token.
  await io();
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;

  if (!claims) redirect("/login");

  const { data: admin } = await supabase
    .from("admins")
    .select("user_id")
    .eq("user_id", claims.sub)
    .maybeSingle();

  if (!admin) redirect("/login?error=bukan-admin");

  return {
    supabase,
    userId: claims.sub,
    email: typeof claims.email === "string" ? claims.email : "",
  };
});

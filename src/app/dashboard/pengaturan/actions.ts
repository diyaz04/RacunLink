"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";

export type FallbackState = { status: "idle" } | { status: "ok" } | { status: "error"; error: string };

export async function saveFallback(_prev: FallbackState, formData: FormData): Promise<FallbackState> {
  const { supabase } = await requireAdmin();
  const url = String(formData.get("default_affiliate_url") ?? "").trim();

  if (url) {
    if (!url.startsWith("https://")) return { status: "error", error: "Link harus diawali https://" };
    try {
      new URL(url);
    } catch {
      return { status: "error", error: "Link tidak valid." };
    }
  }

  const { error } = await supabase
    .from("settings")
    .upsert({ id: 1, default_affiliate_url: url || null }, { onConflict: "id" });
  if (error) {
    console.error("save fallback", error);
    return { status: "error", error: "Gagal menyimpan. Coba lagi." };
  }

  revalidatePath("/dashboard", "layout");
  return { status: "ok" };
}

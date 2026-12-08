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

// ---------------------------------------------------------------------
// Kategori
// ---------------------------------------------------------------------
export type CategoryResult = { ok: true } | { ok: false; error: string };

function cleanName(raw: string): string | { error: string } {
  const name = raw.trim().replace(/\s+/g, " ");
  if (!name) return { error: "Nama kategori wajib diisi." };
  if (name.length > 50) return { error: "Nama kategori maksimal 50 karakter." };
  return name;
}

/** Cek nama kategori sudah dipakai (tidak peka huruf besar/kecil). */
async function nameTaken(
  supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"],
  name: string,
  exceptId?: string,
): Promise<boolean> {
  const escaped = name.replace(/[\\%_]/g, (c) => `\\${c}`);
  let q = supabase.from("categories").select("id").ilike("name", escaped).limit(1);
  if (exceptId) q = q.neq("id", exceptId);
  const { data } = await q;
  return Boolean(data?.length);
}

export async function createCategory(raw: string): Promise<CategoryResult> {
  const { supabase } = await requireAdmin();
  const name = cleanName(raw);
  if (typeof name !== "string") return { ok: false, ...name };
  if (await nameTaken(supabase, name)) return { ok: false, error: "Kategori itu sudah ada." };
  const { error } = await supabase.from("categories").insert({ name });
  if (error) {
    if (error.code === "23505") return { ok: false, error: "Kategori itu sudah ada." };
    console.error("create category", error);
    return { ok: false, error: "Gagal menambah kategori." };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function renameCategory(id: string, raw: string): Promise<CategoryResult> {
  const { supabase } = await requireAdmin();
  const name = cleanName(raw);
  if (typeof name !== "string") return { ok: false, ...name };
  if (await nameTaken(supabase, name, id)) return { ok: false, error: "Nama itu sudah dipakai kategori lain." };
  const { error } = await supabase.from("categories").update({ name }).eq("id", id);
  if (error) {
    if (error.code === "23505") return { ok: false, error: "Nama itu sudah dipakai kategori lain." };
    console.error("rename category", error);
    return { ok: false, error: "Gagal mengganti nama." };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function deleteCategory(id: string): Promise<CategoryResult> {
  const { supabase } = await requireAdmin();
  // Produk di kategori ini otomatis jadi "tanpa kategori" (on delete set null).
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) {
    console.error("delete category", error);
    return { ok: false, error: "Gagal menghapus kategori." };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

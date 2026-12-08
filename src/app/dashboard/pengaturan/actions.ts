"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { normalizeDomain } from "@/lib/domain-name";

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

// ---------------------------------------------------------------------
// Domain (utama + cadangan)
// ---------------------------------------------------------------------
export async function addDomain(raw: string): Promise<CategoryResult> {
  const { supabase } = await requireAdmin();
  const domain = normalizeDomain(raw);
  if (!domain) return { ok: false, error: "Domain tidak valid. Contoh: racunlink.my.id" };

  // Domain pertama otomatis jadi utama.
  const { count, error: countErr } = await supabase.from("domains").select("id", { count: "exact", head: true });
  if (countErr) {
    console.error("count domains", countErr);
    return { ok: false, error: "Gagal membaca daftar domain." };
  }
  const { error } = await supabase.from("domains").insert({ domain, is_primary: !count });
  if (error) {
    if (error.code === "23505") return { ok: false, error: "Domain itu sudah ada." };
    console.error("add domain", error);
    return { ok: false, error: "Gagal menambah domain." };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function setPrimaryDomain(id: string): Promise<CategoryResult> {
  const { supabase } = await requireAdmin();
  const { data: target } = await supabase.from("domains").select("id, is_primary").eq("id", id).maybeSingle();
  if (!target) return { ok: false, error: "Domain tidak ditemukan." };
  if (target.is_primary) return { ok: true };

  const { data: old } = await supabase.from("domains").select("id").eq("is_primary", true).maybeSingle();

  // Hanya boleh satu utama (unique index), jadi lepas yang lama dulu.
  const { error: unsetErr } = await supabase.from("domains").update({ is_primary: false }).eq("is_primary", true);
  if (unsetErr) {
    console.error("unset primary domain", unsetErr);
    return { ok: false, error: "Gagal mengganti domain utama." };
  }
  const { error } = await supabase.from("domains").update({ is_primary: true }).eq("id", id);
  if (error) {
    console.error("set primary domain", error);
    if (old) await supabase.from("domains").update({ is_primary: true }).eq("id", old.id);
    return { ok: false, error: "Gagal mengganti domain utama." };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function deleteDomain(id: string): Promise<CategoryResult> {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase
    .from("domains")
    .delete()
    .eq("id", id)
    .eq("is_primary", false)
    .select("id");
  if (error) {
    console.error("delete domain", error);
    return { ok: false, error: "Gagal menghapus domain." };
  }
  if (!data.length) return { ok: false, error: "Domain utama tidak bisa dihapus. Jadikan domain lain utama dulu." };
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

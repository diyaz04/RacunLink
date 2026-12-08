"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";

export type TemplateResult = { ok: true; id: string } | { ok: false; error: string };

async function makeDefault(supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"], id: string) {
  // Index unik parsial: lepas default lama dulu, baru pasang yang baru.
  const off = await supabase.from("caption_templates").update({ is_default: false }).eq("is_default", true).neq("id", id);
  if (off.error) return off.error;
  const on = await supabase.from("caption_templates").update({ is_default: true }).eq("id", id);
  return on.error;
}

export async function saveTemplate(input: {
  id?: string | null;
  name: string;
  body: string;
  isDefault: boolean;
}): Promise<TemplateResult> {
  const { supabase } = await requireAdmin();
  const name = input.name.trim();
  const body = input.body.replace(/\r\n/g, "\n").trim();

  if (!name) return { ok: false, error: "Nama template wajib diisi." };
  if (name.length > 80) return { ok: false, error: "Nama template maksimal 80 karakter." };
  if (!body) return { ok: false, error: "Isi caption wajib diisi." };
  if (body.length > 2000) return { ok: false, error: "Isi caption maksimal 2000 karakter." };

  let id = input.id ?? null;
  if (id) {
    const { error } = await supabase.from("caption_templates").update({ name, body }).eq("id", id);
    if (error) {
      console.error("update template", error);
      return { ok: false, error: "Gagal menyimpan template." };
    }
  } else {
    const { data, error } = await supabase
      .from("caption_templates")
      .insert({ name, body, is_default: false })
      .select("id")
      .single();
    if (error || !data) {
      console.error("insert template", error);
      return { ok: false, error: "Gagal menyimpan template." };
    }
    id = data.id as string;
  }

  if (input.isDefault) {
    const err = await makeDefault(supabase, id);
    if (err) {
      console.error("set default", err);
      return { ok: false, error: "Template tersimpan, tapi gagal dijadikan default." };
    }
  }

  revalidatePath("/dashboard", "layout");
  return { ok: true, id };
}

export async function setDefaultTemplate(id: string): Promise<TemplateResult> {
  const { supabase } = await requireAdmin();
  const err = await makeDefault(supabase, id);
  if (err) {
    console.error("set default", err);
    return { ok: false, error: "Gagal menjadikan default." };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, id };
}

export async function deleteTemplate(id: string): Promise<TemplateResult> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("caption_templates").delete().eq("id", id);
  if (error) {
    console.error("delete template", error);
    return { ok: false, error: "Gagal menghapus template." };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true, id };
}

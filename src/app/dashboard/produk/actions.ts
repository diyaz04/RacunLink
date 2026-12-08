"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { fromWibInputValue } from "@/lib/format";
import { generateSlug } from "@/lib/slug";
import { cloudinaryReady, destroyImage, publicIdFromUrl, uploadImage } from "@/lib/cloudinary";
import { PREVIEW_DESCRIPTION_MAX, PREVIEW_TITLE_MAX } from "@/lib/preview";

/** Bucket lama Supabase Storage — hanya untuk menghapus gambar produk lama (sebelum pindah ke Cloudinary). */
const LEGACY_BUCKET = "product-images";
/** Gambar sudah dikompres di browser (target < 300 KB); ini batas pengaman di server. */
const MAX_UPLOAD_BYTES = 1024 * 1024;

export type FieldErrors = Partial<
  Record<
    "name" | "price" | "affiliate_url" | "image" | "expires_at" | "category" | "preview_title" | "preview_description",
    string
  >
>;

/** Kolom preview_* belum ada (SQL migrasi 004 belum dijalankan). */
const MISSING_PREVIEW_SQL =
  "Kolom judul/deskripsi preview belum ada. Jalankan supabase/migrations/004_preview_text.sql di Supabase SQL Editor dulu.";

function isMissingColumn(error: { code?: string; message?: string } | null): boolean {
  return Boolean(error && (error.code === "PGRST204" || error.code === "42703") && /preview_/.test(error.message ?? ""));
}

export type SaveState =
  | { status: "idle" }
  | { status: "error"; error: string; fieldErrors?: FieldErrors }
  | { status: "ok"; product: { id: string; slug: string; name: string }; isNew: boolean };

type ParsedInput = {
  name: string;
  price: number | null;
  affiliate_url: string;
  is_active: boolean;
  expires_at: string | null;
  /** Hanya diisi kalau ada isinya / sebelumnya pernah diisi — supaya simpan tetap jalan sebelum migrasi 004. */
  preview?: { preview_title: string | null; preview_description: string | null };
};

function parseInput(formData: FormData): { data?: ParsedInput; fieldErrors: FieldErrors } {
  const fieldErrors: FieldErrors = {};

  const name = String(formData.get("name") ?? "").trim();
  if (!name) fieldErrors.name = "Nama produk wajib diisi.";
  else if (name.length > 150) fieldErrors.name = "Nama produk maksimal 150 karakter.";

  const rawPrice = String(formData.get("price") ?? "").replace(/\D/g, "");
  let price: number | null = null;
  if (rawPrice) {
    price = Number(rawPrice);
    if (!Number.isSafeInteger(price) || price > 1_000_000_000_000) {
      fieldErrors.price = "Harga tidak valid.";
    }
  }

  const affiliate_url = String(formData.get("affiliate_url") ?? "").trim();
  if (!affiliate_url) {
    fieldErrors.affiliate_url = "Link affiliate wajib diisi.";
  } else if (!affiliate_url.startsWith("https://")) {
    fieldErrors.affiliate_url = "Link harus diawali https://";
  } else {
    try {
      new URL(affiliate_url);
    } catch {
      fieldErrors.affiliate_url = "Link tidak valid.";
    }
  }

  const is_active = formData.get("is_active") === "on";

  // Input datetime-local diisi dalam WIB → disimpan sebagai timestamptz (UTC).
  const rawExpires = String(formData.get("expires_at") ?? "").trim();
  let expires_at: string | null = null;
  if (rawExpires) {
    expires_at = fromWibInputValue(rawExpires);
    if (!expires_at) fieldErrors.expires_at = "Tanggal kedaluwarsa tidak valid.";
  }

  const previewTitle = String(formData.get("preview_title") ?? "").trim().replace(/\s+/g, " ");
  if (previewTitle.length > PREVIEW_TITLE_MAX) fieldErrors.preview_title = `Maksimal ${PREVIEW_TITLE_MAX} karakter.`;
  const previewDescription = String(formData.get("preview_description") ?? "").trim().replace(/\s+/g, " ");
  if (previewDescription.length > PREVIEW_DESCRIPTION_MAX) {
    fieldErrors.preview_description = `Maksimal ${PREVIEW_DESCRIPTION_MAX} karakter.`;
  }
  const preview =
    previewTitle || previewDescription || formData.get("had_preview") === "1"
      ? { preview_title: previewTitle || null, preview_description: previewDescription || null }
      : undefined;

  if (Object.keys(fieldErrors).length) return { fieldErrors };
  return { data: { name, price, affiliate_url, is_active, expires_at, preview }, fieldErrors };
}

function getImage(formData: FormData): { file: File | null; error?: string } {
  const file = formData.get("image");
  if (!(file instanceof File) || file.size === 0) return { file: null };
  if (file.type !== "image/jpeg") return { file: null, error: "Gambar harus JPEG hasil olahan form." };
  if (file.size > MAX_UPLOAD_BYTES) return { file: null, error: "Gambar terlalu besar (maks 1 MB setelah dikompres)." };
  return { file };
}

/** Cari kategori berdasarkan nama (tidak peka huruf besar/kecil); buat baru kalau belum ada. */
async function resolveCategory(
  supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"],
  rawName: string,
): Promise<{ id: string | null; error?: string }> {
  const name = rawName.trim().replace(/\s+/g, " ");
  if (!name) return { id: null };
  if (name.length > 50) return { id: null, error: "Nama kategori maksimal 50 karakter." };

  // Escape wildcard LIKE supaya pencocokan nama persis (tanpa beda huruf besar/kecil).
  const escaped = name.replace(/[\\%_]/g, (c) => `\\${c}`);
  const { data: found } = await supabase.from("categories").select("id").ilike("name", escaped).limit(1).maybeSingle();
  if (found) return { id: found.id as string };

  const { data: created, error } = await supabase.from("categories").insert({ name }).select("id").single();
  if (created) return { id: created.id as string };
  // Kalau bentrok unik (dibuat bersamaan), ambil ulang.
  if (error?.code === "23505") {
    const { data: again } = await supabase.from("categories").select("id").eq("name", name).maybeSingle();
    if (again) return { id: again.id as string };
  }
  console.error("create category", error);
  return { id: null, error: "Gagal membuat kategori." };
}

function imageNameFor(slug: string) {
  return `${slug}-${Date.now()}`;
}

/** Hapus gambar: URL Cloudinary → destroy; path lama → Supabase Storage. */
async function removeImage(
  supabase: Awaited<ReturnType<typeof requireAdmin>>["supabase"],
  stored: string | null | undefined,
) {
  if (!stored) return;
  if (/^https?:\/\//i.test(stored)) {
    const publicId = publicIdFromUrl(stored);
    if (publicId) await destroyImage(publicId);
    return;
  }
  const { error } = await supabase.storage.from(LEGACY_BUCKET).remove([stored]);
  if (error) console.error("remove legacy image", error);
}

export async function saveProduct(_prev: SaveState, formData: FormData): Promise<SaveState> {
  const { supabase } = await requireAdmin();

  const { data, fieldErrors } = parseInput(formData);
  const image = getImage(formData);
  if (image.error) fieldErrors.image = image.error;

  const id = String(formData.get("id") ?? "").trim() || null;
  if (!id && !image.file && !fieldErrors.image) fieldErrors.image = "Gambar wajib diupload.";

  if (!data || Object.keys(fieldErrors).length) {
    return { status: "error", error: "Periksa lagi isian yang ditandai.", fieldErrors };
  }
  if (image.file && !cloudinaryReady()) {
    return { status: "error", error: "Cloudinary belum dikonfigurasi. Isi CLOUDINARY_* di environment." };
  }

  const category = await resolveCategory(supabase, String(formData.get("category_name") ?? ""));
  if (category.error) {
    return { status: "error", error: category.error, fieldErrors: { category: category.error } };
  }
  const { preview, ...fields } = data;
  const row = { ...fields, ...preview, category_id: category.id };

  // ---------------- Tambah produk ----------------
  if (!id) {
    let created: { id: string; slug: string } | null = null;
    for (let attempt = 0; attempt < 3 && !created; attempt++) {
      const { data: inserted, error } = await supabase
        .from("products")
        .insert({ ...row, slug: generateSlug(data.name) })
        .select("id, slug")
        .single();
      if (inserted) created = inserted;
      else if (isMissingColumn(error)) return { status: "error", error: MISSING_PREVIEW_SQL };
      else if (error?.code !== "23505") {
        console.error("insert product", error);
        return { status: "error", error: "Gagal menyimpan produk. Coba lagi." };
      }
    }
    if (!created) return { status: "error", error: "Gagal membuat slug unik. Coba lagi." };

    const upload = await uploadImage(image.file!, imageNameFor(created.slug));
    if (!upload.ok) {
      await supabase.from("products").delete().eq("id", created.id);
      return { status: "error", error: `${upload.error} Produk tidak disimpan.` };
    }

    // Database hanya menyimpan URL gambar (Cloudinary).
    const { error: updErr } = await supabase
      .from("products")
      .update({ image_path: upload.url })
      .eq("id", created.id);
    if (updErr) {
      console.error("set image_path", updErr);
      await destroyImage(upload.publicId);
      await supabase.from("products").delete().eq("id", created.id);
      return { status: "error", error: "Gagal menyimpan gambar produk. Coba lagi." };
    }

    revalidatePath("/dashboard", "layout");
    return { status: "ok", isNew: true, product: { id: created.id, slug: created.slug, name: data.name } };
  }

  // ---------------- Edit produk ----------------
  const { data: existing, error: getErr } = await supabase
    .from("products")
    .select("id, slug, image_path")
    .eq("id", id)
    .maybeSingle();
  if (getErr || !existing) return { status: "error", error: "Produk tidak ditemukan." };

  let uploaded: { url: string; publicId: string } | null = null;
  if (image.file) {
    const upload = await uploadImage(image.file, imageNameFor(existing.slug));
    if (!upload.ok) return { status: "error", error: `${upload.error} Perubahan tidak disimpan.` };
    uploaded = upload;
  }

  const { error: updErr } = await supabase
    .from("products")
    .update({ ...row, ...(uploaded ? { image_path: uploaded.url } : {}) })
    .eq("id", id);

  if (updErr) {
    console.error("update product", updErr);
    if (uploaded) await destroyImage(uploaded.publicId);
    if (isMissingColumn(updErr)) return { status: "error", error: MISSING_PREVIEW_SQL };
    return { status: "error", error: "Gagal menyimpan perubahan. Coba lagi." };
  }

  // Gambar lama dihapus SETELAH data baru tersimpan.
  if (uploaded) await removeImage(supabase, existing.image_path);

  revalidatePath("/dashboard", "layout");
  return { status: "ok", isNew: false, product: { id, slug: existing.slug, name: data.name } };
}

/** Toggle cepat Aktif/Nonaktif dari daftar produk. */
export async function setProductActive(id: string, isActive: boolean): Promise<{ ok: boolean; error?: string }> {
  const { supabase } = await requireAdmin();
  const { error } = await supabase.from("products").update({ is_active: isActive }).eq("id", id);
  if (error) {
    console.error("toggle active", error);
    return { ok: false, error: "Gagal mengubah status." };
  }
  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

export async function deleteProduct(id: string): Promise<{ ok: boolean; error?: string }> {
  const { supabase } = await requireAdmin();

  const { data: existing } = await supabase
    .from("products")
    .select("id, image_path")
    .eq("id", id)
    .maybeSingle();
  if (!existing) return { ok: false, error: "Produk tidak ditemukan." };

  const { error } = await supabase.from("products").delete().eq("id", id);
  if (error) {
    console.error("delete product", error);
    return { ok: false, error: "Gagal menghapus produk." };
  }

  await removeImage(supabase, existing.image_path);

  revalidatePath("/dashboard", "layout");
  return { ok: true };
}

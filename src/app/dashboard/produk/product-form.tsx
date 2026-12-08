"use client";

import Link from "next/link";
import { useActionState, useCallback, useEffect, useState, useTransition } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { FbPreview } from "@/components/fb-preview";
import { ShareLinks } from "@/components/share-links";
import { formatRupiah, toWibInputValue } from "@/lib/format";
import type { Product } from "@/lib/types";
import { saveProduct, type SaveState } from "./actions";
import { toast } from "@/components/toaster";
import { ImagePicker } from "./image-picker";
import { PREVIEW_DESCRIPTION_MAX, PREVIEW_TITLE_MAX } from "@/lib/preview";

type Initial = Pick<
  Product,
  "id" | "slug" | "name" | "price" | "affiliate_url" | "is_active" | "expires_at" | "preview_title" | "preview_description"
> & {
  imageSrc: string | null;
  categoryName: string | null;
};

const inputCls =
  "w-full rounded-xl border bg-background px-4 py-3 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/30";

/** Form tambah produk. Setelah berhasil, tampil panel link share + tombol tambah lagi. */
export function NewProductForm({ categories, shareBase }: { categories: string[]; shareBase: string }) {
  const [formKey, setFormKey] = useState(0);
  return (
    <ProductForm key={formKey} categories={categories} shareBase={shareBase} onReset={() => setFormKey((k) => k + 1)} />
  );
}

export function ProductForm({
  initial,
  categories,
  shareBase,
  onReset,
}: {
  initial?: Initial;
  categories: string[];
  shareBase: string;
  onReset?: () => void;
}) {
  const isEdit = Boolean(initial);
  const [state, formAction] = useActionState<SaveState, FormData>(saveProduct, { status: "idle" });
  const [pending, startTransition] = useTransition();

  const [name, setName] = useState(initial?.name ?? "");
  const [priceText, setPriceText] = useState(initial?.price != null ? String(initial.price) : "");
  const [image, setImage] = useState<{ blob: Blob; previewUrl: string } | null>(null);
  const [isActive, setIsActive] = useState(initial?.is_active ?? true);
  const [expires, setExpires] = useState(toWibInputValue(initial?.expires_at));
  const [previewTitle, setPreviewTitle] = useState(initial?.preview_title ?? "");
  const [previewDesc, setPreviewDesc] = useState(initial?.preview_description ?? "");

  useEffect(() => () => {
    if (image) URL.revokeObjectURL(image.previewUrl);
  }, [image]);

  useEffect(() => {
    if (state.status === "ok") toast(state.isNew ? "Produk tersimpan" : "Perubahan tersimpan");
    else if (state.status === "error") toast.error(state.error);
  }, [state]);

  const handleImage = useCallback((result: { blob: Blob; previewUrl: string } | null) => {
    setImage(result);
  }, []);

  const price = priceText ? Number(priceText) : null;
  const fieldErrors = state.status === "error" ? (state.fieldErrors ?? {}) : {};
  const previewSrc = image?.previewUrl ?? initial?.imageSrc ?? null;

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set("price", priceText);
    if (isActive) fd.set("is_active", "on");
    else fd.delete("is_active");
    fd.set("expires_at", expires);
    if (image) fd.set("image", new File([image.blob], "image.jpg", { type: "image/jpeg" }));
    startTransition(() => formAction(fd));
  }

  // Produk baru tersimpan → ganti form dengan panel sukses.
  if (state.status === "ok" && state.isNew) {
    return (
      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-5 rounded-2xl border border-accent/40 bg-card p-5 sm:p-6">
          <p className="flex items-center gap-2 text-lg font-semibold text-accent">
            <CheckCircle2 className="size-6" aria-hidden /> Produk tersimpan!
          </p>
          <p className="text-sm text-muted">Link share siap dibagikan:</p>
          <ShareLinks slug={state.product.slug} base={shareBase} />
          <div className="grid gap-2 pt-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={onReset}
              className="rounded-xl bg-accent px-4 py-3 font-semibold text-accent-foreground"
            >
              Tambah produk lain
            </button>
            <Link
              href="/dashboard/produk"
              className="rounded-xl border border-border px-4 py-3 text-center font-medium hover:border-accent/40"
            >
              Lihat daftar produk
            </Link>
          </div>
        </div>
        <FbPreview
          imageSrc={previewSrc}
          name={name}
          price={price}
          title={previewTitle}
          description={previewDesc}
          base={shareBase}
        />
      </div>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="grid gap-6 lg:grid-cols-[1fr_380px]">
      <div className="space-y-5 rounded-2xl border border-border bg-card p-5 sm:p-6">
        {state.status === "ok" && !state.isNew && (
          <div className="space-y-3 rounded-xl border border-accent/40 bg-accent/5 p-4">
            <p className="flex items-center gap-2 font-semibold text-accent">
              <CheckCircle2 className="size-5" aria-hidden /> Perubahan tersimpan
            </p>
            <ShareLinks slug={state.product.slug} base={shareBase} />
          </div>
        )}

        {initial && <input type="hidden" name="id" value={initial.id} />}

        <div className="space-y-1.5">
          <label htmlFor="name" className="text-sm font-medium">
            Nama produk <span className="text-red-300">*</span>
          </label>
          <input
            id="name"
            name="name"
            required
            maxLength={150}
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={`${inputCls} ${fieldErrors.name ? "border-red-500/60" : "border-border"}`}
          />
          {fieldErrors.name && <p className="text-sm text-red-300">{fieldErrors.name}</p>}
          {initial && <p className="text-xs text-muted">Slug tetap: /p/{initial.slug}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="price" className="text-sm font-medium">
            Harga <span className="font-normal text-muted">(opsional)</span>
          </label>
          <div className="relative">
            <span className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-muted">Rp</span>
            <input
              id="price"
              inputMode="numeric"
              autoComplete="off"
              value={priceText ? new Intl.NumberFormat("id-ID").format(Number(priceText)) : ""}
              onChange={(e) => setPriceText(e.target.value.replace(/\D/g, "").slice(0, 13))}
              className={`${inputCls} pl-11 ${fieldErrors.price ? "border-red-500/60" : "border-border"}`}
              placeholder="0"
            />
          </div>
          {fieldErrors.price && <p className="text-sm text-red-300">{fieldErrors.price}</p>}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="affiliate_url" className="text-sm font-medium">
            Link affiliate Shopee <span className="text-red-300">*</span>
          </label>
          <input
            id="affiliate_url"
            name="affiliate_url"
            type="url"
            inputMode="url"
            required
            defaultValue={initial?.affiliate_url}
            placeholder="https://s.shopee.co.id/…"
            className={`${inputCls} ${fieldErrors.affiliate_url ? "border-red-500/60" : "border-border"}`}
          />
          {fieldErrors.affiliate_url ? (
            <p className="text-sm text-red-300">{fieldErrors.affiliate_url}</p>
          ) : (
            isEdit && <p className="text-xs text-muted">Link share tidak berubah walau link ini diganti.</p>
          )}
        </div>

        <div className="space-y-1.5">
          <label htmlFor="category_name" className="text-sm font-medium">
            Kategori <span className="font-normal text-muted">(opsional)</span>
          </label>
          <input
            id="category_name"
            name="category_name"
            list="category-options"
            maxLength={50}
            autoComplete="off"
            defaultValue={initial?.categoryName ?? ""}
            placeholder="Pilih atau ketik kategori baru"
            className={`${inputCls} ${fieldErrors.category ? "border-red-500/60" : "border-border"}`}
          />
          <datalist id="category-options">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
          {fieldErrors.category ? (
            <p className="text-sm text-red-300">{fieldErrors.category}</p>
          ) : (
            <p className="text-xs text-muted">Ketik nama baru untuk membuat kategori otomatis.</p>
          )}
        </div>

        <fieldset className="space-y-3 rounded-xl border border-border p-4">
          <legend className="px-1 text-sm font-medium">Masa promo</legend>
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span>
              <span className="block text-sm font-medium">Aktif</span>
              <span className="block text-xs text-muted">
                Kalau nonaktif, link share dialihkan ke link fallback.
              </span>
            </span>
            <input
              type="checkbox"
              role="switch"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="peer sr-only"
            />
            <span
              aria-hidden
              className="relative h-6 w-11 shrink-0 rounded-full bg-white/15 transition peer-checked:bg-accent peer-focus-visible:ring-2 peer-focus-visible:ring-accent/50 after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-white after:transition peer-checked:after:translate-x-5 peer-checked:after:bg-accent-foreground"
            />
          </label>
          <div className="space-y-1.5">
            <label htmlFor="expires_at" className="text-sm font-medium">
              Kedaluwarsa <span className="font-normal text-muted">(opsional, WIB)</span>
            </label>
            <div className="flex gap-2">
              <input
                id="expires_at"
                type="datetime-local"
                value={expires}
                onChange={(e) => setExpires(e.target.value)}
                className={`${inputCls} ${fieldErrors.expires_at ? "border-red-500/60" : "border-border"}`}
              />
              {expires && (
                <button
                  type="button"
                  onClick={() => setExpires("")}
                  className="shrink-0 rounded-xl border border-border px-3 text-sm text-muted hover:text-foreground"
                >
                  Hapus
                </button>
              )}
            </div>
            {fieldErrors.expires_at ? (
              <p className="text-sm text-red-300">{fieldErrors.expires_at}</p>
            ) : (
              <p className="text-xs text-muted">Lewat tanggal ini, link otomatis dialihkan ke link fallback.</p>
            )}
          </div>
        </fieldset>

        <fieldset className="space-y-3 rounded-xl border border-border p-4">
          <legend className="px-1 text-sm font-medium">Teks kartu preview FB/WA</legend>
          <p className="text-xs text-muted">
            Opsional. Kosongkan untuk memakai nama produk dan harga. Tulisan domain di kartu tetap tampil (aturan Facebook).
          </p>
          {initial && (initial.preview_title || initial.preview_description) && (
            <input type="hidden" name="had_preview" value="1" />
          )}
          <div className="space-y-1.5">
            <label htmlFor="preview_title" className="flex justify-between text-sm font-medium">
              <span>Judul preview</span>
              <span className="font-normal text-muted">
                {previewTitle.length}/{PREVIEW_TITLE_MAX}
              </span>
            </label>
            <input
              id="preview_title"
              name="preview_title"
              maxLength={PREVIEW_TITLE_MAX}
              value={previewTitle}
              onChange={(e) => setPreviewTitle(e.target.value)}
              placeholder={name || "Sama dengan nama produk"}
              className={`${inputCls} ${fieldErrors.preview_title ? "border-red-500/60" : "border-border"}`}
            />
            {fieldErrors.preview_title && <p className="text-sm text-red-300">{fieldErrors.preview_title}</p>}
          </div>
          <div className="space-y-1.5">
            <label htmlFor="preview_description" className="flex justify-between text-sm font-medium">
              <span>Deskripsi preview</span>
              <span className="font-normal text-muted">
                {previewDesc.length}/{PREVIEW_DESCRIPTION_MAX}
              </span>
            </label>
            <textarea
              id="preview_description"
              name="preview_description"
              rows={2}
              maxLength={PREVIEW_DESCRIPTION_MAX}
              value={previewDesc}
              onChange={(e) => setPreviewDesc(e.target.value)}
              placeholder="Kosong = teks harga otomatis"
              className={`${inputCls} resize-none ${fieldErrors.preview_description ? "border-red-500/60" : "border-border"}`}
            />
            {fieldErrors.preview_description ? (
              <p className="text-sm text-red-300">{fieldErrors.preview_description}</p>
            ) : (
              <p className="text-xs text-muted">Di HP, Facebook biasanya hanya menampilkan judul.</p>
            )}
          </div>
        </fieldset>

        <ImagePicker onChange={handleImage} hasImage={Boolean(previewSrc)} error={fieldErrors.image} />

        {state.status === "error" && (
          <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {state.error}
          </p>
        )}

        {/* HP: tombol simpan menempel di atas bottom nav supaya mudah dijangkau jempol */}
        <div className="sticky bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-10 -mx-5 -mb-5 flex gap-2 rounded-b-2xl border-t border-border bg-card/95 px-5 py-3 backdrop-blur sm:static sm:mx-0 sm:mb-0 sm:justify-end sm:rounded-none sm:border-0 sm:bg-transparent sm:p-0 sm:backdrop-blur-none">
          <Link
            href="/dashboard/produk"
            className="rounded-xl border border-border px-5 py-3 text-center font-medium text-muted hover:text-foreground"
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 font-semibold text-accent-foreground transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60 sm:flex-none"
          >
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {pending ? "Menyimpan…" : isEdit ? "Simpan perubahan" : "Simpan produk"}
          </button>
        </div>
      </div>

      <aside className="space-y-2 lg:sticky lg:top-8 lg:self-start">
        <p className="text-sm font-medium text-muted">Pratinjau di Facebook</p>
        <FbPreview
          imageSrc={previewSrc}
          name={name}
          price={price}
          title={previewTitle}
          description={previewDesc}
          base={shareBase}
        />
        {price !== null && <p className="text-xs text-muted">Harga tampil: {formatRupiah(price)}</p>}
      </aside>
    </form>
  );
}

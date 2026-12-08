"use client";

import Link from "next/link";
import { useActionState, useCallback, useEffect, useState, useTransition } from "react";
import { CheckCircle2, Loader2 } from "lucide-react";
import { FbPreview } from "@/components/fb-preview";
import { ShareLinks } from "@/components/share-links";
import { formatRupiah } from "@/lib/format";
import type { Product } from "@/lib/types";
import { saveProduct, type SaveState } from "./actions";
import { ImagePicker } from "./image-picker";

type Initial = Pick<Product, "id" | "slug" | "name" | "price" | "affiliate_url"> & {
  imageSrc: string | null;
};

const inputCls =
  "w-full rounded-xl border bg-background px-4 py-3 outline-none transition focus:border-accent focus:ring-2 focus:ring-accent/30";

/** Form tambah produk. Setelah berhasil, tampil panel link share + tombol tambah lagi. */
export function NewProductForm() {
  const [formKey, setFormKey] = useState(0);
  return <ProductForm key={formKey} onReset={() => setFormKey((k) => k + 1)} />;
}

export function ProductForm({ initial, onReset }: { initial?: Initial; onReset?: () => void }) {
  const isEdit = Boolean(initial);
  const [state, formAction] = useActionState<SaveState, FormData>(saveProduct, { status: "idle" });
  const [pending, startTransition] = useTransition();

  const [name, setName] = useState(initial?.name ?? "");
  const [priceText, setPriceText] = useState(initial?.price != null ? String(initial.price) : "");
  const [image, setImage] = useState<{ blob: Blob; previewUrl: string } | null>(null);

  useEffect(() => () => {
    if (image) URL.revokeObjectURL(image.previewUrl);
  }, [image]);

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
          <ShareLinks slug={state.product.slug} />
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
        <FbPreview imageSrc={previewSrc} name={name} price={price} />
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
            <ShareLinks slug={state.product.slug} />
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

        <ImagePicker onChange={handleImage} hasImage={Boolean(previewSrc)} error={fieldErrors.image} />

        {state.status === "error" && (
          <p role="alert" className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
            {state.error}
          </p>
        )}

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Link
            href="/dashboard/produk"
            className="rounded-xl border border-border px-5 py-3 text-center font-medium text-muted hover:text-foreground"
          >
            Batal
          </Link>
          <button
            type="submit"
            disabled={pending}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-6 py-3 font-semibold text-accent-foreground transition hover:brightness-110 active:scale-[0.98] disabled:opacity-60"
          >
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {pending ? "Menyimpan…" : isEdit ? "Simpan perubahan" : "Simpan produk"}
          </button>
        </div>
      </div>

      <aside className="space-y-2 lg:sticky lg:top-8 lg:self-start">
        <p className="text-sm font-medium text-muted">Pratinjau di Facebook</p>
        <FbPreview imageSrc={previewSrc} name={name} price={price} />
        {price !== null && <p className="text-xs text-muted">Harga tampil: {formatRupiah(price)}</p>}
      </aside>
    </form>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { MousePointerClick, Pencil, Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { formatRupiah, productStatus } from "@/lib/format";
import { imageUrl, shareUrl } from "@/lib/links";
import { getStatsByProduct, isMissingFunction } from "@/lib/stats";
import type { Product } from "@/lib/types";
import { CopyButton } from "@/components/copy-button";
import { ProductImage } from "@/components/product-image";
import { SourceBadges } from "@/components/source-badges";
import { StatusBadge } from "@/components/status-badge";
import { StatsMissingNotice } from "@/components/stats-missing-notice";
import { ActiveToggle } from "./active-toggle";
import { DeleteProductButton } from "./delete-product-button";

export const metadata: Metadata = { title: "Produk" };

export default function ProductsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Produk</h1>
        <Link
          href="/dashboard/produk/baru"
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 font-semibold text-accent-foreground transition hover:brightness-110 active:scale-[0.98]"
        >
          <Plus className="size-5" aria-hidden /> Tambah Produk
        </Link>
      </div>
      <Suspense fallback={<ListSkeleton />}>
        <ProductList />
      </Suspense>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="grid animate-pulse gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Memuat">
      {[0, 1, 2].map((i) => (
        <div key={i} className="h-80 rounded-2xl bg-card" />
      ))}
    </div>
  );
}

type Row = Pick<Product, "id" | "slug" | "name" | "price" | "image_path" | "is_active" | "expires_at">;

async function ProductList() {
  const { supabase } = await requireAdmin();
  const [{ data, error }, stats] = await Promise.all([
    supabase
      .from("products")
      .select("id, slug, name, price, image_path, is_active, expires_at")
      .order("created_at", { ascending: false })
      .returns<Row[]>(),
    getStatsByProduct(supabase),
  ]);

  if (error) {
    return (
      <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
        Gagal memuat produk. Coba muat ulang halaman.
      </p>
    );
  }

  if (!data.length) {
    return (
      <div className="rounded-2xl border border-dashed border-border px-6 py-16 text-center">
        <p className="text-lg font-semibold">Belum ada produk.</p>
        <p className="mt-1 text-sm text-muted">Tambah racun pertamamu!</p>
        <Link
          href="/dashboard/produk/baru"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-3 font-semibold text-accent-foreground"
        >
          <Plus className="size-5" aria-hidden /> Tambah Produk
        </Link>
      </div>
    );
  }

  const statsReady = !stats.error;
  if (stats.error && !isMissingFunction(stats.error)) console.error("product_click_stats", stats.error);

  return (
    <div className="space-y-4">
      {!statsReady && <StatsMissingNotice />}
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {data.map((p) => {
          const s = stats.map.get(p.id) ?? { total: 0, unique: 0, fb: 0, wa: 0, direct: 0 };
          const href = `/dashboard/produk/${p.id}`;
          return (
            <li key={p.id} className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
              <Link href={href} className="block">
                <ProductImage src={imageUrl(p.image_path)} alt={p.name} />
              </Link>
              <div className="flex flex-1 flex-col gap-3 p-4">
                <div className="flex items-start justify-between gap-2">
                  <Link href={href} className="line-clamp-2 font-semibold hover:text-accent">
                    {p.name}
                  </Link>
                  <StatusBadge status={productStatus(p)} />
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="font-medium">
                    {p.price !== null ? formatRupiah(Number(p.price)) : <span className="text-muted">Tanpa harga</span>}
                  </span>
                  <span className="inline-flex items-center gap-1 text-muted" title="Klik 30 hari terakhir">
                    <MousePointerClick className="size-4" aria-hidden />
                    <span className="tabular-nums">{statsReady ? s.total : "–"}</span> klik · 30 hari
                  </span>
                </div>
                {statsReady && <SourceBadges counts={s} />}
                <ActiveToggle id={p.id} isActive={p.is_active} name={p.name} />
                <div className="mt-auto flex gap-2 pt-1">
                  <CopyButton text={shareUrl(p.slug, "fb")} label="FB" className="flex-1" />
                  <CopyButton text={shareUrl(p.slug, "wa")} label="WA" className="flex-1" />
                  <Link
                    href={`/dashboard/produk/${p.id}/edit`}
                    aria-label={`Edit ${p.name}`}
                    className="inline-flex items-center justify-center rounded-xl border border-border p-2 text-muted hover:border-accent/40 hover:text-foreground"
                  >
                    <Pencil className="size-4" aria-hidden />
                  </Link>
                  <DeleteProductButton id={p.id} name={p.name} compact />
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ChevronLeft, ChevronRight, MousePointerClick, Pencil, Plus, Tag } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getShareBase } from "@/lib/domains";
import { formatRupiah, productStatus } from "@/lib/format";
import { imageUrl, shareUrl } from "@/lib/links";
import { getStatsByProduct, isMissingFunction, type ProductStats } from "@/lib/stats";
import type { Product } from "@/lib/types";
import { CopyButton } from "@/components/copy-button";
import { ProductImage } from "@/components/product-image";
import { SourceBadges } from "@/components/source-badges";
import { StatusBadge } from "@/components/status-badge";
import { StatsMissingNotice } from "@/components/stats-missing-notice";
import { ActiveToggle } from "./active-toggle";
import { DeleteProductButton } from "./delete-product-button";
import { ProductFilters, type FilterValues } from "./product-filters";

export const metadata: Metadata = { title: "Produk" };

const PAGE_SIZE = 20;
const UUID_RE = /^[0-9a-f-]{36}$/i;
const EMPTY_STATS: ProductStats = { total: 0, unique: 0, fb: 0, wa: 0, direct: 0 };

type SP = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? "";

function parseFilters(sp: SP): FilterValues & { page: number } {
  const kategori = one(sp.kategori);
  const status = one(sp.status);
  const sort = one(sp.sort);
  return {
    q: one(sp.q).slice(0, 100),
    kategori: kategori === "none" || UUID_RE.test(kategori) ? kategori : "",
    status: ["aktif", "nonaktif", "kedaluwarsa"].includes(status) ? status : "",
    sort: ["klik", "nama"].includes(sort) ? sort : "terbaru",
    page: Math.max(1, Math.min(1000, Number.parseInt(one(sp.page), 10) || 1)),
  };
}

export default function ProductsPage({ searchParams }: PageProps<"/dashboard/produk">) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-2xl font-bold">Produk</h1>
        <Link
          href="/dashboard/produk/baru"
          className="hidden items-center gap-2 rounded-xl bg-accent px-4 py-2.5 font-semibold text-accent-foreground transition hover:brightness-110 active:scale-[0.98] sm:inline-flex"
        >
          <Plus className="size-5" aria-hidden /> Tambah Produk
        </Link>
      </div>
      {/* HP: tombol tambah di jangkauan jempol, di atas bottom nav */}
      <Link
        href="/dashboard/produk/baru"
        aria-label="Tambah Produk"
        className="fixed right-4 bottom-20 z-30 grid size-14 place-items-center rounded-full bg-accent text-accent-foreground shadow-lg shadow-black/50 transition active:scale-95 sm:hidden"
      >
        <Plus className="size-7" aria-hidden />
      </Link>
      <Suspense fallback={<ListSkeleton />}>
        <ProductList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function ListSkeleton() {
  return (
    <div className="space-y-4">
      <div className="h-11 animate-pulse rounded-xl bg-card" />
      <div className="grid animate-pulse gap-4 sm:grid-cols-2 xl:grid-cols-3" aria-busy="true" aria-label="Memuat">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-96 rounded-2xl bg-card" />
        ))}
      </div>
    </div>
  );
}

type Row = Pick<Product, "id" | "slug" | "name" | "price" | "image_path" | "is_active" | "expires_at" | "created_at"> & {
  category: { name: string } | null;
};

async function ProductList({ searchParams }: Pick<PageProps<"/dashboard/produk">, "searchParams">) {
  const { supabase } = await requireAdmin();
  const f = parseFilters(await searchParams);
  const nowIso = new Date().toISOString();

  let query = supabase
    .from("products")
    .select("id, slug, name, price, image_path, is_active, expires_at, created_at, category:categories(name)", {
      count: "exact",
    });

  if (f.q) query = query.ilike("name", `%${f.q.replace(/[\\%_]/g, (c) => `\\${c}`)}%`);
  if (f.kategori === "none") query = query.is("category_id", null);
  else if (f.kategori) query = query.eq("category_id", f.kategori);
  if (f.status === "aktif") query = query.eq("is_active", true).or(`expires_at.is.null,expires_at.gt.${nowIso}`);
  else if (f.status === "nonaktif") query = query.eq("is_active", false);
  else if (f.status === "kedaluwarsa") query = query.eq("is_active", true).lte("expires_at", nowIso);

  const start = (f.page - 1) * PAGE_SIZE;
  if (f.sort === "nama") query = query.order("name", { ascending: true }).range(start, start + PAGE_SIZE - 1);
  else if (f.sort === "terbaru") query = query.order("created_at", { ascending: false }).range(start, start + PAGE_SIZE - 1);
  // "klik": ambil semua yang cocok (maks 1000), diurutkan setelah digabung statistik.
  else query = query.order("created_at", { ascending: false }).range(0, 999);

  const [{ data, error, count }, stats, { data: cats }, shareBase] = await Promise.all([
    query.returns<Row[]>(),
    getStatsByProduct(supabase),
    supabase.from("categories").select("id, name").order("name"),
    getShareBase(),
  ]);

  const filters = <ProductFilters values={f} categories={(cats ?? []) as { id: string; name: string }[]} />;

  if (error) {
    console.error("list products", error);
    return (
      <div className="space-y-4">
        {filters}
        <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
          Gagal memuat produk. Coba muat ulang halaman.
        </p>
      </div>
    );
  }

  const isFiltered = Boolean(f.q || f.kategori || f.status);
  const total = count ?? data.length;

  if (total === 0 && !isFiltered) {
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

  let rows = data;
  if (f.sort === "klik") {
    rows = [...data]
      .sort((a, b) => (stats.map.get(b.id)?.total ?? 0) - (stats.map.get(a.id)?.total ?? 0))
      .slice(start, start + PAGE_SIZE);
  }
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-4">
      {filters}
      {!statsReady && <StatsMissingNotice />}
      <p className="text-sm text-muted">
        {total} produk{isFiltered ? " cocok" : ""}
        {totalPages > 1 && ` · halaman ${f.page} dari ${totalPages}`}
      </p>

      {rows.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted">
          Tidak ada produk yang cocok dengan filter.
        </p>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {rows.map((p) => (
            <ProductCard key={p.id} p={p} s={stats.map.get(p.id) ?? EMPTY_STATS} statsReady={statsReady} shareBase={shareBase} />
          ))}
        </ul>
      )}

      {totalPages > 1 && <Pagination f={f} totalPages={totalPages} />}
    </div>
  );
}

function ProductCard({ p, s, statsReady, shareBase }: { p: Row; s: ProductStats; statsReady: boolean; shareBase: string }) {
  const href = `/dashboard/produk/${p.id}`;
  return (
    <li className="flex flex-col overflow-hidden rounded-2xl border border-border bg-card">
      <Link href={href} className="relative block">
        <ProductImage src={imageUrl(p.image_path)} alt={p.name} />
        <span className="absolute top-2 left-2 rounded-full bg-background/85 shadow-sm backdrop-blur">
          <StatusBadge status={productStatus(p)} />
        </span>
      </Link>
      <div className="flex flex-1 flex-col gap-3 p-4">
        <Link href={href} className="line-clamp-2 font-semibold hover:text-accent">
          {p.name}
        </Link>
        {p.category && (
          <p className="-mt-2 inline-flex items-center gap-1 text-xs text-muted">
            <Tag className="size-3" aria-hidden /> {p.category.name}
          </p>
        )}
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
          <CopyButton text={shareUrl(p.slug, "fb", shareBase)} label="FB" className="flex-1" />
          <CopyButton text={shareUrl(p.slug, "wa", shareBase)} label="WA" className="flex-1" />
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
}

function Pagination({ f, totalPages }: { f: FilterValues & { page: number }; totalPages: number }) {
  const href = (page: number) => {
    const params = new URLSearchParams();
    if (f.q) params.set("q", f.q);
    if (f.kategori) params.set("kategori", f.kategori);
    if (f.status) params.set("status", f.status);
    if (f.sort !== "terbaru") params.set("sort", f.sort);
    if (page > 1) params.set("page", String(page));
    const qs = params.toString();
    return qs ? `/dashboard/produk?${qs}` : "/dashboard/produk";
  };
  const btn = "inline-flex items-center gap-1 rounded-xl border border-border px-4 py-2 text-sm font-medium";
  return (
    <nav className="flex items-center justify-between gap-2" aria-label="Halaman">
      {f.page > 1 ? (
        <Link href={href(f.page - 1)} className={`${btn} hover:border-accent/40`}>
          <ChevronLeft className="size-4" aria-hidden /> Sebelumnya
        </Link>
      ) : (
        <span className={`${btn} opacity-40`}>
          <ChevronLeft className="size-4" aria-hidden /> Sebelumnya
        </span>
      )}
      <span className="text-sm text-muted tabular-nums">
        {f.page} / {totalPages}
      </span>
      {f.page < totalPages ? (
        <Link href={href(f.page + 1)} className={`${btn} hover:border-accent/40`}>
          Berikutnya <ChevronRight className="size-4" aria-hidden />
        </Link>
      ) : (
        <span className={`${btn} opacity-40`}>
          Berikutnya <ChevronRight className="size-4" aria-hidden />
        </span>
      )}
    </nav>
  );
}

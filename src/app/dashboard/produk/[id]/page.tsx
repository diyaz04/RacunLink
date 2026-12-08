import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft, ExternalLink, Pencil, RefreshCw } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getShareBase } from "@/lib/domains";
import { formatRupiah, productStatus } from "@/lib/format";
import { imageUrl, shareUrl } from "@/lib/links";
import { getProductDaily, getProductSummary, isMissingFunction } from "@/lib/stats";
import type { CaptionTemplate } from "@/lib/caption";
import { CaptionPicker } from "@/components/caption-picker";
import { DailyClicksChart } from "@/components/daily-clicks-chart";
import { FbPreview } from "@/components/fb-preview";
import { PageSkeleton } from "@/components/page-skeleton";
import { ShareLinks } from "@/components/share-links";
import { SourceBadges } from "@/components/source-badges";
import { StatusBadge } from "@/components/status-badge";
import { StatsMissingNotice } from "@/components/stats-missing-notice";
import { DeleteProductButton } from "../delete-product-button";

export const metadata: Metadata = { title: "Detail Produk" };

export default function ProductDetailPage({ params }: PageProps<"/dashboard/produk/[id]">) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <Link href="/dashboard/produk" className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Produk
      </Link>
      <Suspense fallback={<PageSkeleton />}>
        <Detail params={params} />
      </Suspense>
    </div>
  );
}

async function Detail({ params }: Pick<PageProps<"/dashboard/produk/[id]">, "params">) {
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const { supabase } = await requireAdmin();
  const shareBase = await getShareBase();

  const [{ data: product }, { data: templates }, { summary, error: sumErr }, { points, error: dailyErr }] = await Promise.all([
    supabase
      .from("products")
      .select("*, category:categories(name)") // "*": kolom preview_* (migrasi 004) opsional
      .eq("id", id)
      .maybeSingle(),
    supabase
      .from("caption_templates")
      .select("id, name, body, is_default")
      .order("is_default", { ascending: false })
      .order("created_at", { ascending: true })
      .returns<CaptionTemplate[]>(),
    getProductSummary(supabase, id),
    getProductDaily(supabase, id),
  ]);
  if (!product) notFound();

  const statsError = sumErr ?? dailyErr;
  if (statsError && !isMissingFunction(statsError)) console.error("stats produk", statsError);
  const price = product.price === null ? null : Number(product.price);
  const cat = product.category as { name: string } | { name: string }[] | null;
  const categoryName = (Array.isArray(cat) ? cat[0]?.name : cat?.name) ?? null;
  const debugUrl = `https://developers.facebook.com/tools/debug/?q=${encodeURIComponent(shareUrl(product.slug, undefined, shareBase))}`;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-2xl font-bold break-words">{product.name}</h1>
            <StatusBadge status={productStatus(product)} />
          </div>
          <p className="text-sm text-muted">
            {price !== null ? formatRupiah(price) : "Tanpa harga"} ·{" "}
            <a href={product.affiliate_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 hover:text-accent">
              Link affiliate <ExternalLink className="size-3.5" aria-hidden />
            </a>
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/dashboard/produk/${product.id}/edit`}
            className="inline-flex items-center gap-2 rounded-xl border border-border px-4 py-2 text-sm font-medium hover:border-accent/40"
          >
            <Pencil className="size-4" aria-hidden /> Edit
          </Link>
          <DeleteProductButton id={product.id} name={product.name} redirectTo="/dashboard/produk" />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[380px_1fr]">
        <div className="space-y-4">
          <FbPreview
            imageSrc={imageUrl(product.image_path)}
            name={product.name}
            price={price}
            title={product.preview_title}
            description={product.preview_description}
            base={shareBase}
          />
          <div className="space-y-3 rounded-2xl border border-border bg-card p-4">
            <p className="text-sm font-medium">Link share</p>
            <ShareLinks slug={product.slug} base={shareBase} />
            <a
              href={debugUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border px-3 py-2 text-sm font-medium text-muted hover:border-accent/40 hover:text-foreground"
            >
              <RefreshCw className="size-4" aria-hidden /> Refresh preview FB
            </a>
            <p className="text-xs text-muted">
              Habis ganti gambar/nama, buka ini lalu klik <b>Scrape Again</b> agar Facebook memakai preview terbaru.
            </p>
          </div>
        </div>

        <div className="space-y-4">
          <section className="rounded-2xl border border-border bg-card p-4">
            <h2 className="mb-3 font-semibold">Caption siap salin</h2>
            <CaptionPicker
              shareBase={shareBase}
              templates={templates ?? []}
              product={{ name: product.name, price, slug: product.slug, category: categoryName }}
            />
          </section>
          {statsError ? (
            <StatsMissingNotice />
          ) : (
            <>
              <div className="grid grid-cols-3 gap-3">
                <StatCard label="Total klik" value={summary.total} />
                <StatCard label="Klik unik" value={summary.unique} hint="per orang per hari" />
                <StatCard label="Hari ini" value={summary.today} accent />
              </div>
              <div className="rounded-2xl border border-border bg-card p-4">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <p className="font-semibold">Klik harian</p>
                    <p className="text-xs text-muted">30 hari terakhir (WIB) · {summary.last30} klik</p>
                  </div>
                  <SourceBadges counts={{ fb: summary.fb30, wa: summary.wa30, direct: summary.direct30 }} />
                </div>
                <DailyClicksChart data={points} />
                <div className="mt-2 flex gap-4 text-xs text-muted">
                  <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded bg-accent" /> Klik</span>
                  <span className="inline-flex items-center gap-1.5"><span className="h-0.5 w-4 rounded border-t border-dashed border-muted" /> Klik unik</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function StatCard({ label, value, hint, accent = false }: { label: string; value: number; hint?: string; accent?: boolean }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="text-xs text-muted sm:text-sm">{label}</p>
      <p className={`mt-1 text-2xl font-bold tabular-nums sm:text-3xl ${accent ? "text-accent" : ""}`}>
        {new Intl.NumberFormat("id-ID").format(value)}
      </p>
      {hint && <p className="mt-0.5 hidden text-xs text-muted sm:block">{hint}</p>}
    </div>
  );
}

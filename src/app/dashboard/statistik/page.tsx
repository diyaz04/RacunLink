import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Clock, FileSpreadsheet } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { PRESETS, parseRange, todayWib, type DateRange } from "@/lib/range";
import { getGlobalStats, isMissingFunction, type TopProduct } from "@/lib/stats";
import { DailyClicksChart } from "@/components/daily-clicks-chart";
import { HourlyBarChart, SourceBarChart } from "@/components/stats-charts";
import { StatsMissingNotice } from "@/components/stats-missing-notice";

export const metadata: Metadata = { title: "Statistik" };

const num = new Intl.NumberFormat("id-ID");
const dec = new Intl.NumberFormat("id-ID", { maximumFractionDigits: 1 });
const pad = (h: number) => String(h).padStart(2, "0");

export default function StatsPage({ searchParams }: PageProps<"/dashboard/statistik">) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <h1 className="text-2xl font-bold">Statistik</h1>
      <Suspense fallback={<StatsSkeleton />}>
        <Stats searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

function StatsSkeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Memuat">
      <div className="h-12 rounded-2xl bg-card" />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-card" />
        ))}
      </div>
      <div className="h-80 rounded-2xl bg-card" />
    </div>
  );
}

async function Stats({ searchParams }: Pick<PageProps<"/dashboard/statistik">, "searchParams">) {
  const { supabase } = await requireAdmin();
  const today = todayWib();
  const range = parseRange(await searchParams, today);
  const { summary, daily, hourly, top, error } = await getGlobalStats(supabase, range.from, range.to);

  if (error && !isMissingFunction(error)) console.error("statistik global", error);

  const maxHour = hourly.reduce((best, h) => (h.total > (best?.total ?? 0) ? h : best), null as (typeof hourly)[number] | null);
  const bestHour = maxHour && maxHour.total > 0 ? maxHour.hour : null;

  return (
    <div className="space-y-6">
      <RangeFilter range={range} today={today} />

      {error ? (
        <StatsMissingNotice file="003_stats_global.sql" />
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <StatCard label="Total klik" value={num.format(summary.total)} accent />
            <StatCard label="Klik unik" value={num.format(summary.unique)} hint="per orang per hari" />
            <StatCard label="Produk aktif" value={num.format(summary.activeProducts)} hint="saat ini" />
            <StatCard label="Rata-rata / hari" value={dec.format(summary.total / range.days)} hint={`${range.days} hari`} />
          </div>

          <section className="rounded-2xl border border-border bg-card p-4">
            <h2 className="font-semibold">Klik harian</h2>
            <p className="mb-3 text-xs text-muted">{range.label} (WIB)</p>
            <DailyClicksChart data={daily} />
          </section>

          <div className="grid gap-6 lg:grid-cols-[1fr_1.6fr]">
            <section className="rounded-2xl border border-border bg-card p-4">
              <h2 className="mb-3 font-semibold">Klik per sumber</h2>
              <SourceBarChart
                data={[
                  { key: "fb", label: "Facebook", total: summary.fb },
                  { key: "wa", label: "WhatsApp", total: summary.wa },
                  { key: "direct", label: "Langsung", total: summary.direct },
                ]}
              />
            </section>

            <section className="rounded-2xl border border-border bg-card p-4">
              <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="font-semibold">Jam ramai</h2>
                  <p className="text-xs text-muted">Total klik per jam (WIB)</p>
                </div>
                {bestHour !== null && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-xs font-semibold text-accent">
                    <Clock className="size-3.5" aria-hidden />
                    Jam terbaik posting: {pad(bestHour)}.00–{pad((bestHour + 1) % 24)}.00
                  </span>
                )}
              </div>
              <HourlyBarChart data={hourly} bestHour={bestHour} />
            </section>
          </div>

          <TopProducts top={top} />
        </>
      )}
    </div>
  );
}

function RangeFilter({ range, today }: { range: DateRange; today: string }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-3 lg:flex-row lg:items-center lg:justify-between">
      <nav className="grid grid-cols-3 gap-1 rounded-xl bg-background p-1 sm:inline-grid" aria-label="Rentang waktu">
        {PRESETS.map((p) => {
          const active = range.preset === p;
          return (
            <Link
              key={p}
              href={`/dashboard/statistik?range=${p}`}
              aria-current={active ? "page" : undefined}
              className={`rounded-lg px-4 py-2 text-center text-sm font-medium transition ${
                active ? "bg-accent text-accent-foreground" : "text-muted hover:text-foreground"
              }`}
            >
              {p} hari
            </Link>
          );
        })}
      </nav>

      <form method="get" action="/dashboard/statistik" className="flex flex-wrap items-end gap-2">
        <label className="flex-1 space-y-1 text-xs text-muted sm:flex-none">
          Dari
          <input
            type="date"
            name="from"
            required
            max={today}
            defaultValue={range.from}
            className={`block w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground ${
              range.preset === "custom" ? "border-accent/50" : "border-border"
            }`}
          />
        </label>
        <label className="flex-1 space-y-1 text-xs text-muted sm:flex-none">
          Sampai
          <input
            type="date"
            name="to"
            required
            max={today}
            defaultValue={range.to}
            className={`block w-full rounded-lg border bg-background px-3 py-2 text-sm text-foreground ${
              range.preset === "custom" ? "border-accent/50" : "border-border"
            }`}
          />
        </label>
        <button
          type="submit"
          className="rounded-lg border border-border px-4 py-2 text-sm font-medium hover:border-accent/40 hover:text-accent"
        >
          Terapkan
        </button>
      </form>

      <a
        href={`/api/export?${range.preset === "custom" ? `from=${range.from}&to=${range.to}` : `range=${range.preset}`}`}
        download
        className="inline-flex items-center justify-center gap-2 rounded-lg bg-accent px-4 py-2 text-sm font-semibold text-accent-foreground transition hover:brightness-110"
      >
        <FileSpreadsheet className="size-4" aria-hidden /> Export Excel
      </a>
    </div>
  );
}

function StatCard({ label, value, hint, accent = false }: { label: string; value: string; hint?: string; accent?: boolean }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className={`mt-1 text-2xl font-bold tabular-nums sm:text-3xl ${accent ? "text-accent" : ""}`}>{value}</p>
      {hint && <p className="mt-0.5 text-xs text-muted">{hint}</p>}
    </div>
  );
}

const SOURCE_LABEL = { fb: "Facebook", wa: "WhatsApp", direct: "Langsung" } as const;
function topSource(p: TopProduct): string {
  const entries = (["fb", "wa", "direct"] as const).map((k) => [k, p[k]] as const);
  const [key, val] = entries.reduce((a, b) => (b[1] > a[1] ? b : a));
  return val > 0 ? SOURCE_LABEL[key] : "–";
}

function TopProducts({ top }: { top: TopProduct[] }) {
  return (
    <section className="rounded-2xl border border-border bg-card">
      <h2 className="p-4 pb-2 font-semibold">10 produk teratas</h2>
      {top.length === 0 ? (
        <p className="px-4 pb-6 text-sm text-muted">Belum ada klik di rentang ini.</p>
      ) : (
        <>
          {/* Tabel untuk layar lebar */}
          <table className="hidden w-full text-sm sm:table">
            <thead className="text-left text-xs text-muted">
              <tr className="border-b border-border">
                <th className="px-4 py-2 font-medium">#</th>
                <th className="px-4 py-2 font-medium">Produk</th>
                <th className="px-4 py-2 text-right font-medium">Klik</th>
                <th className="px-4 py-2 text-right font-medium">Unik</th>
                <th className="px-4 py-2 font-medium">Sumber terbanyak</th>
              </tr>
            </thead>
            <tbody>
              {top.map((p, i) => (
                <tr key={p.id} className="border-b border-border/60 last:border-0">
                  <td className="px-4 py-3 text-muted tabular-nums">{i + 1}</td>
                  <td className="px-4 py-3">
                    <Link href={`/dashboard/produk/${p.id}`} className="font-medium hover:text-accent">
                      {p.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-right font-semibold tabular-nums">{num.format(p.total)}</td>
                  <td className="px-4 py-3 text-right tabular-nums text-muted">{num.format(p.unique)}</td>
                  <td className="px-4 py-3 text-muted">{topSource(p)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* Kartu untuk HP */}
          <ol className="divide-y divide-border/60 sm:hidden">
            {top.map((p, i) => (
              <li key={p.id} className="flex items-center gap-3 px-4 py-3">
                <span className="w-5 text-sm text-muted tabular-nums">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <Link href={`/dashboard/produk/${p.id}`} className="line-clamp-1 font-medium hover:text-accent">
                    {p.name}
                  </Link>
                  <p className="text-xs text-muted">
                    {num.format(p.unique)} unik · {topSource(p)}
                  </p>
                </div>
                <span className="font-semibold tabular-nums">{num.format(p.total)}</span>
              </li>
            ))}
          </ol>
        </>
      )}
    </section>
  );
}

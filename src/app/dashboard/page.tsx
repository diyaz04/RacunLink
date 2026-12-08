import Link from "next/link";
import { Suspense } from "react";
import { Package, Plus } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { PageSkeleton } from "@/components/page-skeleton";

export default function DashboardPage() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <DashboardHome />
    </Suspense>
  );
}

function greeting() {
  const hour = Number(
    new Intl.DateTimeFormat("id-ID", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Jakarta" }).format(
      new Date(),
    ),
  );
  if (hour < 11) return "Selamat pagi";
  if (hour < 15) return "Selamat siang";
  if (hour < 19) return "Selamat sore";
  return "Selamat malam";
}

async function DashboardHome() {
  const { supabase, email } = await requireAdmin();
  const { count, error } = await supabase
    .from("products")
    .select("id", { count: "exact", head: true });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">{greeting()} 👋</h1>
        <p className="mt-1 text-sm text-muted">Masuk sebagai {email}</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-card p-5">
          <div className="flex items-center gap-2 text-sm text-muted">
            <Package className="size-4" aria-hidden /> Jumlah produk
          </div>
          <p className="mt-2 text-4xl font-bold">{error ? "–" : (count ?? 0)}</p>
          {error && <p className="mt-1 text-xs text-red-300">Gagal memuat data.</p>}
        </div>

        <Link
          href="/dashboard/produk"
          className="flex items-center justify-center gap-2 rounded-2xl border border-dashed border-accent/40 p-5 font-semibold text-accent transition hover:bg-accent/5"
        >
          <Plus className="size-5" aria-hidden /> Kelola produk
        </Link>
      </div>
    </div>
  );
}

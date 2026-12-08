import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { PageSkeleton } from "@/components/page-skeleton";
import { siteUrl } from "@/lib/links";
import type { DomainRow } from "@/lib/domains";
import { CategoryManager } from "./category-manager";
import { DomainManager } from "./domain-manager";
import { FallbackForm } from "./fallback-form";

export const metadata: Metadata = { title: "Pengaturan" };

export default function SettingsPage() {
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl font-bold">Pengaturan</h1>
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  const { supabase } = await requireAdmin();
  const [{ data }, { data: cats }, { data: domains }] = await Promise.all([
    supabase.from("settings").select("default_affiliate_url").eq("id", 1).maybeSingle(),
    supabase.from("categories").select("id, name, products(count)").order("name"),
    supabase
      .from("domains")
      .select("id, domain, is_primary")
      .order("is_primary", { ascending: false })
      .order("created_at", { ascending: true })
      .returns<DomainRow[]>(),
  ]);
  const categories = (cats ?? []).map((c) => ({
    id: c.id as string,
    name: c.name as string,
    productCount: (c.products as { count: number }[] | null)?.[0]?.count ?? 0,
  }));

  return (
    <div className="space-y-6">
      <section id="fallback" className="scroll-mt-20 space-y-4 rounded-2xl border border-border bg-card p-5">
        <div>
          <h2 className="font-semibold">Link fallback</h2>
          <p className="mt-1 text-sm text-muted">
            Tujuan cadangan supaya pengunjung tidak pernah mentok di halaman kosong.
          </p>
        </div>
        <FallbackForm initial={data?.default_affiliate_url ?? ""} />
      </section>

      <section id="domain" className="scroll-mt-20 space-y-4 rounded-2xl border border-border bg-card p-5">
        <div>
          <h2 className="font-semibold">Domain</h2>
          <p className="mt-1 text-sm text-muted">
            Link share dibuat dengan domain utama. Simpan domain cadangan untuk jaga-jaga kalau domain utama diblokir.
          </p>
        </div>
        <DomainManager domains={domains ?? []} envBase={siteUrl()} />
      </section>

      <section id="kategori" className="scroll-mt-20 space-y-4 rounded-2xl border border-border bg-card p-5">
        <div>
          <h2 className="font-semibold">Kategori</h2>
          <p className="mt-1 text-sm text-muted">Untuk merapikan katalog dan filter di daftar produk.</p>
        </div>
        <CategoryManager categories={categories} />
      </section>
    </div>
  );
}

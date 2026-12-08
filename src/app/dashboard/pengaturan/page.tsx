import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { PageSkeleton } from "@/components/page-skeleton";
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
  const { data } = await supabase.from("settings").select("default_affiliate_url").eq("id", 1).maybeSingle();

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
    </div>
  );
}

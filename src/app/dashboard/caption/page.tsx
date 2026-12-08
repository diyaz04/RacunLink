import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { getShareBase } from "@/lib/domains";
import type { CaptionTemplate } from "@/lib/caption";
import { PageSkeleton } from "@/components/page-skeleton";
import { CaptionManager } from "./caption-manager";

export const metadata: Metadata = { title: "Caption" };

export default function CaptionPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Template caption</h1>
        <p className="mt-1 text-sm text-muted">
          Tulis sekali, pakai di semua produk. Placeholder otomatis diisi data produk.
        </p>
      </div>
      <Suspense fallback={<PageSkeleton />}>
        <Content />
      </Suspense>
    </div>
  );
}

async function Content() {
  const { supabase } = await requireAdmin();
  const shareBase = await getShareBase();
  const { data, error } = await supabase
    .from("caption_templates")
    .select("id, name, body, is_default")
    .order("is_default", { ascending: false })
    .order("created_at", { ascending: true })
    .returns<CaptionTemplate[]>();

  if (error) {
    return (
      <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">
        Gagal memuat template. Coba muat ulang halaman.
      </p>
    );
  }
  return <CaptionManager templates={data} shareBase={shareBase} />;
}

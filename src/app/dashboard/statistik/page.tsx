import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { PageSkeleton } from "@/components/page-skeleton";

export const metadata: Metadata = { title: "Statistik" };

export default function Page() {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <Content />
    </Suspense>
  );
}

async function Content() {
  await requireAdmin();
  return (
    <div>
      <h1 className="text-2xl font-bold">Statistik</h1>
      <p className="mt-2 text-sm text-muted">Segera hadir (Step 7).</p>
    </div>
  );
}

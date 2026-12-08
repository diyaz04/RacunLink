import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { PageSkeleton } from "@/components/page-skeleton";
import { NewProductForm } from "../product-form";

export const metadata: Metadata = { title: "Tambah Produk" };

export default function NewProductPage() {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <div>
        <Link href="/dashboard/produk" className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
          <ArrowLeft className="size-4" aria-hidden /> Produk
        </Link>
        <h1 className="mt-2 text-2xl font-bold">Tambah produk</h1>
      </div>
      <Suspense fallback={<PageSkeleton />}>
        <Guarded />
      </Suspense>
    </div>
  );
}

async function Guarded() {
  const { supabase } = await requireAdmin();
  const { data } = await supabase.from("categories").select("name").order("name");
  return <NewProductForm categories={(data ?? []).map((c) => c.name as string)} />;
}

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ArrowLeft } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { getShareBase } from "@/lib/domains";
import { imageUrl } from "@/lib/links";
import { PageSkeleton } from "@/components/page-skeleton";
import { ProductForm } from "../../product-form";
import { DeleteProductButton } from "../../delete-product-button";

export const metadata: Metadata = { title: "Edit Produk" };

export default function EditProductPage({ params }: PageProps<"/dashboard/produk/[id]/edit">) {
  return (
    <div className="mx-auto max-w-5xl space-y-6">
      <Link href="/dashboard/produk" className="inline-flex items-center gap-1 text-sm text-muted hover:text-foreground">
        <ArrowLeft className="size-4" aria-hidden /> Produk
      </Link>
      <Suspense fallback={<PageSkeleton />}>
        <EditContent params={params} />
      </Suspense>
    </div>
  );
}

async function EditContent({ params }: Pick<PageProps<"/dashboard/produk/[id]/edit">, "params">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();

  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const [{ data: product }, { data: cats }, shareBase] = await Promise.all([
    supabase
      .from("products")
      .select("*, category:categories(name)") // "*": kolom preview_* (migrasi 004) opsional
      .eq("id", id)
      .maybeSingle(),
    supabase.from("categories").select("name").order("name"),
    getShareBase(),
  ]);
  if (!product) notFound();
  const cat = product.category as { name: string } | { name: string }[] | null;
  const categoryName = (Array.isArray(cat) ? cat[0]?.name : cat?.name) ?? null;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4">
        <h1 className="text-2xl font-bold">Edit produk</h1>
        <DeleteProductButton id={product.id} name={product.name} redirectTo="/dashboard/produk" />
      </div>
      <ProductForm
        shareBase={shareBase}
        categories={(cats ?? []).map((c) => c.name as string)}
        initial={{
          categoryName,
          id: product.id,
          slug: product.slug,
          name: product.name,
          price: product.price === null ? null : Number(product.price),
          affiliate_url: product.affiliate_url,
          is_active: product.is_active,
          expires_at: product.expires_at,
          preview_title: product.preview_title ?? null,
          preview_description: product.preview_description ?? null,
          imageSrc: imageUrl(product.image_path),
        }}
      />
    </div>
  );
}

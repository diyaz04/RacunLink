import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { requireAdmin } from "@/lib/auth";

/** Peringatan merah di dashboard selama link fallback belum diisi. */
export async function FallbackWarning() {
  const { supabase } = await requireAdmin();
  const { data, error } = await supabase.from("settings").select("default_affiliate_url").eq("id", 1).maybeSingle();
  if (error || data?.default_affiliate_url) return null;

  return (
    <div role="alert" className="mb-6 flex items-start gap-3 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm text-red-200">
      <AlertTriangle className="mt-0.5 size-5 shrink-0 text-red-400" aria-hidden />
      <p>
        <b>Link fallback belum diisi.</b> Produk nonaktif atau kedaluwarsa belum punya tujuan cadangan.{" "}
        <Link href="/dashboard/pengaturan#fallback" className="font-semibold underline underline-offset-2 hover:text-white">
          Isi sekarang
        </Link>
      </p>
    </div>
  );
}

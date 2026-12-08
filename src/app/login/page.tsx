import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { BrandMark, Glow } from "@/components/brand";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk" };

const URL_ERRORS: Record<string, string> = {
  "bukan-admin": "Akun ini bukan admin RacunLink.",
  env:
    "Server belum membaca NEXT_PUBLIC_SUPABASE_URL / NEXT_PUBLIC_SUPABASE_ANON_KEY. Di Netlify: pastikan keduanya terisi, lalu Deploys → Trigger deploy → Clear cache and deploy site (variabel NEXT_PUBLIC_* ditanam saat build). Di lokal: isi .env.local lalu restart npm run dev.",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="relative flex flex-1 items-center justify-center px-6 py-12">
      <Glow />
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-2 flex justify-center" aria-label="RacunLink">
          <BrandMark size="md" />
        </Link>
        <p className="mb-8 text-center text-sm text-muted">Link promosi dengan preview memikat.</p>
        <div className="rounded-2xl border border-border bg-card/90 p-6 shadow-2xl shadow-black/40 backdrop-blur sm:p-8">
          <h1 className="text-lg font-semibold">Masuk admin</h1>
          <p className="mt-1 mb-6 text-sm text-muted">Khusus pemilik RacunLink.</p>
          <Suspense fallback={<LoginForm />}>
            <LoginFormWithError searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}

async function LoginFormWithError({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const { error } = await searchParams;
  const key = Array.isArray(error) ? error[0] : error;
  return <LoginForm urlError={(key && URL_ERRORS[key]) || null} />;
}

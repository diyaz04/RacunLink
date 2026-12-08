import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Masuk · RacunLink" };

const URL_ERRORS: Record<string, string> = {
  "bukan-admin": "Akun ini bukan admin RacunLink.",
  env: "Konfigurasi Supabase belum diisi di .env.local.",
};

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 items-center justify-center px-6 py-12">
      <div className="w-full max-w-sm">
        <Link href="/" className="mb-8 block text-center text-3xl font-extrabold tracking-tight">
          Racun<span className="text-accent">Link</span>
        </Link>
        <div className="rounded-2xl border border-border bg-card p-6 sm:p-8">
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

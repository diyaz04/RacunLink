import Link from "next/link";

export default function Home() {
  return (
    <main className="flex flex-1 items-center justify-center px-6">
      <div className="w-full max-w-sm rounded-2xl border border-border bg-card p-8 text-center">
        <h1 className="text-4xl font-extrabold tracking-tight">
          Racun<span className="text-accent">Link</span>
        </h1>
        <p className="mt-3 text-sm text-muted">
          Link promosi dengan preview gambar sendiri, langsung ke toko.
        </p>
        <Link
          href="/login"
          className="mt-8 inline-flex w-full items-center justify-center rounded-xl bg-accent px-5 py-3 font-semibold text-accent-foreground transition hover:brightness-110 active:scale-[0.98]"
        >
          Masuk
        </Link>
      </div>
    </main>
  );
}

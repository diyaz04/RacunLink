import Link from "next/link";
import { ImageIcon, MousePointerClick, Zap } from "lucide-react";
import { BrandMark, Glow } from "@/components/brand";

const FEATURES = [
  { icon: ImageIcon, title: "Preview gambar sendiri", text: "Gambar dan judul pilihanmu tampil rapi di Facebook dan WhatsApp." },
  { icon: Zap, title: "Langsung ke toko", text: "Sekali klik, pembeli langsung masuk halaman produk. Tanpa halaman perantara." },
  { icon: MousePointerClick, title: "Klik tercatat", text: "Lihat produk mana yang paling ramai dan jam terbaik untuk posting." },
];

export default function Home() {
  return (
    <main className="relative flex flex-1 flex-col items-center justify-center px-6 py-16">
      <Glow />
      <div className="w-full max-w-3xl text-center">
        <BrandMark />
        <h1 className="mx-auto mt-8 max-w-xl text-3xl leading-tight font-bold text-balance sm:text-5xl">
          Satu link racun, <span className="text-accent">preview memikat</span>, langsung ke keranjang.
        </h1>
        <p className="mx-auto mt-4 max-w-md text-muted text-pretty">
          Alat pribadi untuk membuat link promosi affiliate yang enak dibagikan di grup dan status.
        </p>
        <Link
          href="/login"
          className="mt-8 inline-flex items-center justify-center rounded-xl bg-accent px-8 py-3.5 font-semibold text-accent-foreground shadow-[0_8px_30px_-8px] shadow-accent/50 transition hover:brightness-110 active:scale-[0.98]"
        >
          Masuk ke dashboard
        </Link>

        <ul className="mt-14 grid gap-3 text-left sm:grid-cols-3">
          {FEATURES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-2xl border border-border bg-card/70 p-5 backdrop-blur">
              <span className="grid size-9 place-items-center rounded-lg bg-accent/15 text-accent">
                <Icon className="size-5" aria-hidden />
              </span>
              <p className="mt-3 font-semibold">{title}</p>
              <p className="mt-1 text-sm text-muted">{text}</p>
            </li>
          ))}
        </ul>
      </div>
    </main>
  );
}

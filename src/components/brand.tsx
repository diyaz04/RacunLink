import { Link2 } from "lucide-react";

const SIZES = {
  sm: { text: "text-xl", box: "size-7 rounded-lg", icon: "size-4" },
  md: { text: "text-3xl", box: "size-9 rounded-xl", icon: "size-5" },
  lg: { text: "text-4xl", box: "size-11 rounded-xl", icon: "size-6" },
} as const;

/** Logo teks RacunLink dengan aksen lime. */
export function BrandMark({ size = "lg" }: { size?: keyof typeof SIZES }) {
  const s = SIZES[size];
  return (
    <span className={`inline-flex items-center gap-2 font-extrabold tracking-tight ${s.text}`}>
      <span className={`grid place-items-center bg-accent text-accent-foreground shadow-[0_0_30px_-6px] shadow-accent/60 ${s.box}`}>
        <Link2 className={s.icon} strokeWidth={2.5} aria-hidden />
      </span>
      <span>
        Racun<span className="text-accent">Link</span>
      </span>
    </span>
  );
}

/** Cahaya lime samar di belakang konten halaman publik. */
export function Glow() {
  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 -z-10 overflow-hidden">
      <div className="absolute -top-40 left-1/2 size-[36rem] -translate-x-1/2 rounded-full bg-accent/10 blur-3xl" />
      <div className="absolute right-[-10rem] bottom-[-12rem] size-[28rem] rounded-full bg-accent/5 blur-3xl" />
    </div>
  );
}

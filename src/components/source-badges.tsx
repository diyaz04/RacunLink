import type { SourceCounts } from "@/lib/stats";

const ITEMS = [
  { key: "fb", label: "FB", cls: "bg-[#1877f2]/15 text-[#6ea8ff]" },
  { key: "wa", label: "WA", cls: "bg-[#25d366]/15 text-[#5ee08f]" },
  { key: "direct", label: "Langsung", cls: "bg-white/10 text-muted" },
] as const;

export function SourceBadges({ counts }: { counts: SourceCounts }) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {ITEMS.map(({ key, label, cls }) => (
        <span key={key} className={`rounded-md px-2 py-0.5 text-xs font-medium tabular-nums ${cls}`}>
          {label} {counts[key]}
        </span>
      ))}
    </div>
  );
}

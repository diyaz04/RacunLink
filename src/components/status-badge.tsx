import { STATUS_LABEL } from "@/lib/format";
import type { ProductStatus } from "@/lib/types";

const STATUS_STYLE: Record<ProductStatus, string> = {
  aktif: "bg-accent/15 text-accent",
  segera: "bg-yellow-400/15 text-yellow-300",
  nonaktif: "bg-white/10 text-muted",
  kedaluwarsa: "bg-red-500/15 text-red-300",
};

export function StatusBadge({ status }: { status: ProductStatus }) {
  return (
    <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${STATUS_STYLE[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

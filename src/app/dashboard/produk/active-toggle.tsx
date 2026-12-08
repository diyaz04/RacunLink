"use client";

import { useOptimistic, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "@/components/toaster";
import { setProductActive } from "./actions";

/** Toggle Aktif/Nonaktif langsung dari kartu produk. */
export function ActiveToggle({ id, isActive, name }: { id: string; isActive: boolean; name: string }) {
  const router = useRouter();
  const [optimistic, setOptimistic] = useOptimistic(isActive);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function toggle() {
    const next = !optimistic;
    setError(null);
    startTransition(async () => {
      setOptimistic(next);
      const res = await setProductActive(id, next);
      if (!res.ok) {
        setError(res.error ?? "Gagal.");
        toast.error(res.error ?? "Gagal mengubah status.");
      } else {
        toast(next ? "Link diaktifkan" : "Link dinonaktifkan");
      }
      router.refresh();
    });
  }

  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-muted">{error ? <span className="text-red-300">{error}</span> : optimistic ? "Link aktif" : "Link nonaktif"}</span>
      <button
        type="button"
        role="switch"
        aria-checked={optimistic}
        aria-label={`Aktifkan ${name}`}
        disabled={pending}
        onClick={toggle}
        className={`relative h-6 w-11 shrink-0 rounded-full transition disabled:opacity-60 ${optimistic ? "bg-accent" : "bg-white/15"}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 size-5 rounded-full transition ${
            optimistic ? "translate-x-5 bg-accent-foreground" : "bg-white"
          }`}
        />
      </button>
    </div>
  );
}

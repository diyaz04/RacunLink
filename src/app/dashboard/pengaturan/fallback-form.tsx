"use client";

import { useActionState } from "react";
import { Check, Loader2 } from "lucide-react";
import { saveFallback, type FallbackState } from "./actions";

export function FallbackForm({ initial }: { initial: string }) {
  const [state, action, pending] = useActionState<FallbackState, FormData>(saveFallback, { status: "idle" });

  return (
    <form action={action} className="space-y-3">
      <div className="space-y-1.5">
        <label htmlFor="default_affiliate_url" className="text-sm font-medium">
          Link affiliate Shopee umum
        </label>
        <input
          id="default_affiliate_url"
          name="default_affiliate_url"
          type="url"
          inputMode="url"
          defaultValue={initial}
          placeholder="https://s.shopee.co.id/…"
          className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
        />
        <p className="text-xs text-muted">
          Dipakai saat produk nonaktif, kedaluwarsa, dihapus, atau slug tidak ditemukan. Kosongkan untuk mematikan.
        </p>
      </div>
      {state.status === "error" && <p className="text-sm text-red-300">{state.error}</p>}
      <div className="flex items-center justify-end gap-3">
        {state.status === "ok" && !pending && (
          <span className="inline-flex items-center gap-1 text-sm text-accent">
            <Check className="size-4" aria-hidden /> Tersimpan
          </span>
        )}
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-5 py-2.5 font-semibold text-accent-foreground disabled:opacity-60"
        >
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Simpan
        </button>
      </div>
    </form>
  );
}

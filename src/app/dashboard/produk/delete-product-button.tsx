"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Trash2 } from "lucide-react";
import { toast } from "@/components/toaster";
import { deleteProduct } from "./actions";

export function DeleteProductButton({
  id,
  name,
  redirectTo,
  compact = false,
}: {
  id: string;
  name: string;
  redirectTo?: string;
  compact?: boolean;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function confirm() {
    setError(null);
    startTransition(async () => {
      const res = await deleteProduct(id);
      if (!res.ok) {
        setError(res.error ?? "Gagal menghapus produk.");
        return;
      }
      dialogRef.current?.close();
      toast("Produk dihapus");
      if (redirectTo) router.push(redirectTo);
      router.refresh();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={() => dialogRef.current?.showModal()}
        aria-label={`Hapus ${name}`}
        className={`inline-flex items-center justify-center gap-2 rounded-xl border border-border text-sm font-medium text-muted transition hover:border-red-500/50 hover:text-red-300 ${
          compact ? "p-2" : "px-4 py-2"
        }`}
      >
        <Trash2 className="size-4" aria-hidden />
        {!compact && "Hapus"}
      </button>

      <dialog
        ref={dialogRef}
        onClick={(e) => {
          if (e.target === dialogRef.current && !pending) dialogRef.current.close();
        }}
        className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-border bg-card p-0 text-foreground backdrop:bg-black/70"
      >
        <div className="space-y-4 p-6">
          <div className="mx-auto grid size-12 place-items-center rounded-full bg-red-500/10 text-red-300">
            <Trash2 className="size-6" aria-hidden />
          </div>
          <div className="text-center">
            <h2 className="text-lg font-semibold">Hapus produk?</h2>
            <p className="mt-1 text-sm text-muted">
              <span className="font-medium text-foreground">{name}</span> beserta gambar dan data kliknya akan dihapus
              permanen. Link share-nya akan dialihkan ke link fallback.
            </p>
          </div>
          {error && <p className="text-center text-sm text-red-300">{error}</p>}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => dialogRef.current?.close()}
              className="rounded-xl border border-border px-4 py-2.5 font-medium text-muted hover:text-foreground"
            >
              Batal
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={confirm}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-2.5 font-semibold text-white hover:bg-red-600 disabled:opacity-60"
            >
              {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
              Hapus
            </button>
          </div>
        </div>
      </dialog>
    </>
  );
}

"use client";

import { useEffect, useRef } from "react";
import { Loader2, Trash2 } from "lucide-react";

/** Modal konfirmasi (bukan alert browser). Kontrol lewat prop `open`. */
export function ConfirmDialog({
  open,
  title,
  children,
  confirmLabel = "Hapus",
  pending = false,
  error,
  onConfirm,
  onClose,
}: {
  open: boolean;
  title: string;
  children: React.ReactNode;
  confirmLabel?: string;
  pending?: boolean;
  error?: string | null;
  onConfirm: () => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onCancel={(e) => {
        if (pending) e.preventDefault();
      }}
      onClick={(e) => {
        if (e.target === ref.current && !pending) onClose();
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-sm rounded-2xl border border-border bg-card p-0 text-foreground backdrop:bg-black/70"
    >
      <div className="space-y-4 p-6">
        <div className="mx-auto grid size-12 place-items-center rounded-full bg-red-500/10 text-red-300">
          <Trash2 className="size-6" aria-hidden />
        </div>
        <div className="text-center">
          <h2 className="text-lg font-semibold">{title}</h2>
          <div className="mt-1 text-sm text-muted">{children}</div>
        </div>
        {error && <p className="text-center text-sm text-red-300">{error}</p>}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={onClose}
            className="rounded-xl border border-border px-4 py-2.5 font-medium text-muted hover:text-foreground"
          >
            Batal
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={onConfirm}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-red-500 px-4 py-2.5 font-semibold text-white hover:bg-red-600 disabled:opacity-60"
          >
            {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </dialog>
  );
}

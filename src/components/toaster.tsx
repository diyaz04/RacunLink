"use client";

import { useSyncExternalStore } from "react";
import { CheckCircle2, CircleAlert, X } from "lucide-react";

type ToastType = "success" | "error";
type Toast = { id: number; message: string; type: ToastType };

let toasts: Toast[] = [];
let nextId = 1;
const listeners = new Set<() => void>();
const EMPTY: Toast[] = [];

function emit() {
  listeners.forEach((l) => l());
}

function dismiss(id: number) {
  toasts = toasts.filter((t) => t.id !== id);
  emit();
}

/** Tampilkan notifikasi singkat di pojok layar. Bisa dipanggil dari komponen client mana pun. */
export function toast(message: string, type: ToastType = "success") {
  const id = nextId++;
  toasts = [...toasts.slice(-2), { id, message, type }];
  emit();
  setTimeout(() => dismiss(id), type === "error" ? 5000 : 2500);
}

toast.error = (message: string) => toast(message, "error");

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function Toaster() {
  const items = useSyncExternalStore(
    subscribe,
    () => toasts,
    () => EMPTY,
  );

  return (
    <div
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 top-16 z-50 flex flex-col items-center gap-2 px-4 md:top-auto md:bottom-6 md:items-end md:px-6"
    >
      {items.map((t) => (
        <div
          key={t.id}
          role={t.type === "error" ? "alert" : "status"}
          className={`toast-in pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-xl border bg-card px-4 py-3 text-sm shadow-lg shadow-black/40 ${
            t.type === "error" ? "border-red-500/40" : "border-accent/40"
          }`}
        >
          {t.type === "error" ? (
            <CircleAlert className="size-5 shrink-0 text-red-300" aria-hidden />
          ) : (
            <CheckCircle2 className="size-5 shrink-0 text-accent" aria-hidden />
          )}
          <span className="flex-1">{t.message}</span>
          <button
            type="button"
            onClick={() => dismiss(t.id)}
            aria-label="Tutup notifikasi"
            className="rounded p-1 text-muted hover:text-foreground"
          >
            <X className="size-4" aria-hidden />
          </button>
        </div>
      ))}
    </div>
  );
}

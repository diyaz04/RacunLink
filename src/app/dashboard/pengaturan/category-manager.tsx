"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Pencil, Plus, Trash2, X } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { toast } from "@/components/toaster";
import { createCategory, deleteCategory, renameCategory, type CategoryResult } from "./actions";

export type CategoryRow = { id: string; name: string; productCount: number };

const inputCls =
  "w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/30";

export function CategoryManager({ categories }: { categories: CategoryRow[] }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [newName, setNewName] = useState("");
  const [editing, setEditing] = useState<{ id: string; name: string } | null>(null);
  const [toDelete, setToDelete] = useState<CategoryRow | null>(null);

  function run(fn: () => Promise<CategoryResult>, after?: () => void, success?: string) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) {
        setError(res.error);
        return;
      }
      after?.();
      if (success) toast(success);
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => createCategory(newName), () => setNewName(""), "Kategori ditambahkan");
        }}
        className="flex gap-2"
      >
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          maxLength={50}
          placeholder="Kategori baru, mis. Fashion Pria"
          aria-label="Nama kategori baru"
          className={inputCls}
        />
        <button
          type="submit"
          disabled={pending || !newName.trim()}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden /> Tambah
        </button>
      </form>

      {error && !toDelete && <p className="text-sm text-red-300">{error}</p>}

      {categories.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted">
          Belum ada kategori. Kategori juga bisa dibuat langsung dari form produk.
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {categories.map((c) => (
            <li key={c.id} className="flex items-center gap-2 px-3 py-2.5">
              {editing?.id === c.id ? (
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(() => renameCategory(c.id, editing.name), () => setEditing(null), "Nama kategori diganti");
                  }}
                  className="flex flex-1 items-center gap-2"
                >
                  <input
                    autoFocus
                    value={editing.name}
                    maxLength={50}
                    onChange={(e) => setEditing({ id: c.id, name: e.target.value })}
                    aria-label={`Nama baru untuk ${c.name}`}
                    className={inputCls}
                  />
                  <button type="submit" disabled={pending} aria-label="Simpan nama" className="rounded-lg p-2 text-accent hover:bg-accent/10">
                    {pending ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
                  </button>
                  <button type="button" onClick={() => setEditing(null)} aria-label="Batal" className="rounded-lg p-2 text-muted hover:bg-white/5">
                    <X className="size-4" aria-hidden />
                  </button>
                </form>
              ) : (
                <>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">{c.name}</span>
                  <span className="shrink-0 text-xs text-muted">{c.productCount} produk</span>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setEditing({ id: c.id, name: c.name });
                    }}
                    aria-label={`Ganti nama ${c.name}`}
                    className="rounded-lg p-2 text-muted hover:bg-white/5 hover:text-foreground"
                  >
                    <Pencil className="size-4" aria-hidden />
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setToDelete(c);
                    }}
                    aria-label={`Hapus ${c.name}`}
                    className="rounded-lg p-2 text-muted hover:bg-red-500/10 hover:text-red-300"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </>
              )}
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Hapus kategori?"
        pending={pending}
        error={toDelete ? error : null}
        onClose={() => !pending && setToDelete(null)}
        onConfirm={() => toDelete && run(() => deleteCategory(toDelete.id), () => setToDelete(null), "Kategori dihapus")}
      >
        Kategori <span className="font-medium text-foreground">{toDelete?.name}</span> dihapus.
        {toDelete && toDelete.productCount > 0 && ` ${toDelete.productCount} produk di dalamnya jadi tanpa kategori (produk tidak ikut terhapus).`}
      </ConfirmDialog>
    </div>
  );
}

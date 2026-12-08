"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Globe, Loader2, Plus, Star, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { toast } from "@/components/toaster";
import type { DomainRow } from "@/lib/domains";
import { addDomain, deleteDomain, setPrimaryDomain, type CategoryResult } from "./actions";

export function DomainManager({ domains, envBase }: { domains: DomainRow[]; envBase: string }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [newDomain, setNewDomain] = useState("");
  const [toDelete, setToDelete] = useState<DomainRow | null>(null);

  function run(fn: () => Promise<CategoryResult>, after?: () => void, id: string | null = null, success?: string) {
    setError(null);
    setBusyId(id);
    startTransition(async () => {
      const res = await fn();
      setBusyId(null);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      after?.();
      if (success) toast(success);
      router.refresh();
    });
  }

  const primary = domains.find((d) => d.is_primary);

  return (
    <div className="space-y-3">
      <p className="rounded-xl border border-border bg-background px-3 py-2 text-sm">
        <span className="text-muted">Link share saat ini memakai </span>
        <span className="font-mono break-all">{primary ? `https://${primary.domain}` : envBase}</span>
        {!primary && <span className="text-muted"> (dari NEXT_PUBLIC_SITE_URL)</span>}
      </p>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run(() => addDomain(newDomain), () => setNewDomain(""), null, "Domain ditambahkan");
        }}
        className="flex gap-2"
      >
        <input
          value={newDomain}
          onChange={(e) => setNewDomain(e.target.value)}
          maxLength={253}
          inputMode="url"
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          placeholder="racunlink.my.id"
          aria-label="Domain baru"
          className="w-full rounded-xl border border-border bg-background px-3 py-2 text-sm outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
        />
        <button
          type="submit"
          disabled={pending || !newDomain.trim()}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-accent px-4 text-sm font-semibold text-accent-foreground disabled:opacity-50"
        >
          <Plus className="size-4" aria-hidden /> Tambah
        </button>
      </form>

      {error && !toDelete && <p className="text-sm text-red-300">{error}</p>}

      {domains.length === 0 ? (
        <p className="rounded-xl border border-dashed border-border px-4 py-6 text-center text-sm text-muted">
          Belum ada domain. Domain pertama yang ditambah otomatis jadi utama.
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-xl border border-border">
          {domains.map((d) => (
            <li key={d.id} className="flex flex-wrap items-center gap-2 px-3 py-2.5">
              <Globe className="size-4 shrink-0 text-muted" aria-hidden />
              <span className="min-w-0 flex-1 truncate font-mono text-sm">{d.domain}</span>
              {d.is_primary ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2.5 py-1 text-xs font-semibold text-accent">
                  <Star className="size-3 fill-current" aria-hidden /> Utama
                </span>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => run(() => setPrimaryDomain(d.id), undefined, d.id, `${d.domain} jadi domain utama`)}
                    className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-medium hover:border-accent/40 hover:text-accent disabled:opacity-50"
                  >
                    {busyId === d.id ? <Loader2 className="size-3 animate-spin" aria-hidden /> : <Star className="size-3" aria-hidden />}
                    Jadikan utama
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setError(null);
                      setToDelete(d);
                    }}
                    aria-label={`Hapus ${d.domain}`}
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

      <p className="text-xs text-muted">
        Domain harus sudah tersambung ke Netlify (lihat README). Link lama di domain mana pun tetap jalan selama
        domainnya masih tersambung.
      </p>

      <ConfirmDialog
        open={toDelete !== null}
        title="Hapus domain?"
        pending={pending}
        error={toDelete ? error : null}
        onClose={() => !pending && setToDelete(null)}
        onConfirm={() => toDelete && run(() => deleteDomain(toDelete.id), () => setToDelete(null), null, "Domain dihapus")}
      >
        <span className="font-mono text-foreground">{toDelete?.domain}</span> dihapus dari daftar. Link yang sudah
        dibagikan dengan domain ini tetap jalan selama domainnya masih tersambung di Netlify.
      </ConfirmDialog>
    </div>
  );
}

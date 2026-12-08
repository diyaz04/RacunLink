"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Check, Loader2, Pencil, Plus, Star, Trash2 } from "lucide-react";
import { PLACEHOLDERS, renderCaption, type CaptionTemplate } from "@/lib/caption";
import { shareUrl } from "@/lib/links";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { deleteTemplate, saveTemplate, setDefaultTemplate } from "./actions";

const sample = (base: string) => ({
  nama: "Sepatu Lari Pria Ringan",
  harga: 129000,
  link: shareUrl("sepatu-lari-pria-ringan-x7k2", "fb", base),
  kategori: "Fashion Pria",
});

type Draft = { id: string | null; name: string; body: string; isDefault: boolean };

export function CaptionManager({ templates, shareBase }: { templates: CaptionTemplate[]; shareBase: string }) {
  const SAMPLE = sample(shareBase);
  const router = useRouter();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [toDelete, setToDelete] = useState<CaptionTemplate | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [flash, setFlash] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function notify(msg: string) {
    setFlash(msg);
    setTimeout(() => setFlash(null), 2500);
  }

  function run(fn: () => Promise<{ ok: boolean; error?: string }>, success: string, after?: () => void) {
    setError(null);
    startTransition(async () => {
      const res = await fn();
      if (!res.ok) {
        setError(res.error ?? "Terjadi kesalahan.");
        return;
      }
      after?.();
      notify(success);
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      {flash && (
        <p role="status" className="flex items-center gap-2 rounded-xl border border-accent/40 bg-accent/10 px-4 py-2.5 text-sm text-accent">
          <Check className="size-4" aria-hidden /> {flash}
        </p>
      )}

      {draft ? (
        <Editor
          draft={draft}
          sample={SAMPLE}
          pending={pending}
          error={error}
          onCancel={() => {
            setDraft(null);
            setError(null);
          }}
          onSave={(d) => run(() => saveTemplate(d), "Template tersimpan", () => setDraft(null))}
        />
      ) : (
        <button
          type="button"
          onClick={() => setDraft({ id: null, name: "", body: "", isDefault: templates.length === 0 })}
          className="inline-flex items-center gap-2 rounded-xl bg-accent px-4 py-2.5 font-semibold text-accent-foreground transition hover:brightness-110 active:scale-[0.98]"
        >
          <Plus className="size-5" aria-hidden /> Tambah template
        </button>
      )}

      {templates.length === 0 ? (
        <p className="rounded-2xl border border-dashed border-border px-6 py-12 text-center text-sm text-muted">
          Belum ada template. Buat satu supaya caption tinggal salin.
        </p>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {templates.map((t) => (
            <li key={t.id} className="flex flex-col gap-3 rounded-2xl border border-border bg-card p-4">
              <div className="flex items-start justify-between gap-2">
                <p className="font-semibold">{t.name}</p>
                {t.is_default && (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent/15 px-2.5 py-0.5 text-xs font-medium text-accent">
                    <Star className="size-3" aria-hidden /> Default
                  </span>
                )}
              </div>
              <p className="whitespace-pre-wrap rounded-xl bg-background p-3 text-sm text-muted">
                {renderCaption(t.body, SAMPLE)}
              </p>
              <div className="mt-auto flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setDraft({ id: t.id, name: t.name, body: t.body, isDefault: t.is_default });
                    window.scrollTo({ top: 0, behavior: "smooth" });
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm font-medium hover:border-accent/40"
                >
                  <Pencil className="size-4" aria-hidden /> Edit
                </button>
                {!t.is_default && (
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => run(() => setDefaultTemplate(t.id), `"${t.name}" jadi default`)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border px-3 py-2 text-sm font-medium text-muted hover:border-accent/40 hover:text-foreground"
                  >
                    <Star className="size-4" aria-hidden /> Jadikan default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setError(null);
                    setToDelete(t);
                  }}
                  aria-label={`Hapus ${t.name}`}
                  className="ml-auto inline-flex items-center rounded-xl border border-border p-2 text-muted hover:border-red-500/50 hover:text-red-300"
                >
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Hapus template?"
        pending={pending}
        error={toDelete ? error : null}
        onClose={() => !pending && setToDelete(null)}
        onConfirm={() => toDelete && run(() => deleteTemplate(toDelete.id), "Template dihapus", () => setToDelete(null))}
      >
        Template <span className="font-medium text-foreground">{toDelete?.name}</span> akan dihapus permanen.
      </ConfirmDialog>
    </div>
  );
}

function Editor({
  draft,
  sample: SAMPLE,
  pending,
  error,
  onSave,
  onCancel,
}: {
  draft: Draft;
  sample: ReturnType<typeof sample>;
  pending: boolean;
  error: string | null;
  onSave: (d: Draft) => void;
  onCancel: () => void;
}) {
  const [name, setName] = useState(draft.name);
  const [body, setBody] = useState(draft.body);
  const [isDefault, setIsDefault] = useState(draft.isDefault);
  const areaRef = useRef<HTMLTextAreaElement>(null);

  function insert(token: string) {
    const el = areaRef.current;
    if (!el) {
      setBody((b) => b + token);
      return;
    }
    const start = el.selectionStart ?? body.length;
    const end = el.selectionEnd ?? body.length;
    const next = body.slice(0, start) + token + body.slice(end);
    setBody(next);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + token.length, start + token.length);
    });
  }

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        onSave({ id: draft.id, name, body, isDefault });
      }}
      className="space-y-4 rounded-2xl border border-accent/30 bg-card p-5"
    >
      <h2 className="font-semibold">{draft.id ? "Edit template" : "Template baru"}</h2>

      <div className="space-y-1.5">
        <label htmlFor="tpl-name" className="text-sm font-medium">
          Nama template
        </label>
        <input
          id="tpl-name"
          value={name}
          maxLength={80}
          onChange={(e) => setName(e.target.value)}
          placeholder="mis. Promo flash sale"
          className="w-full rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="tpl-body" className="text-sm font-medium">
          Isi caption
        </label>
        <div className="flex flex-wrap gap-1.5">
          {PLACEHOLDERS.map((p) => (
            <button
              key={p.token}
              type="button"
              onClick={() => insert(p.token)}
              title={`Sisipkan ${p.label}`}
              className="rounded-lg border border-accent/30 bg-accent/10 px-2.5 py-1 font-mono text-xs text-accent hover:bg-accent/20"
            >
              {p.token}
            </button>
          ))}
        </div>
        <textarea
          id="tpl-body"
          ref={areaRef}
          value={body}
          maxLength={2000}
          rows={6}
          onChange={(e) => setBody(e.target.value)}
          placeholder="🔥 {nama} cuma {harga}! Cek di sini 👉 {link}"
          className="w-full resize-y rounded-xl border border-border bg-background px-4 py-3 outline-none focus:border-accent focus:ring-2 focus:ring-accent/30"
        />
      </div>

      <div className="space-y-1.5">
        <p className="text-sm font-medium">Pratinjau</p>
        <p className="min-h-12 whitespace-pre-wrap rounded-xl border border-dashed border-border bg-background p-3 text-sm">
          {body.trim() ? renderCaption(body, SAMPLE) : <span className="text-muted">Pratinjau muncul di sini…</span>}
        </p>
        <p className="text-xs text-muted">Data contoh. Kalau harga/kategori produk kosong, bagian itu otomatis dihilangkan.</p>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={isDefault}
          onChange={(e) => setIsDefault(e.target.checked)}
          disabled={draft.isDefault}
          className="size-4 accent-[#a3e635]"
        />
        Jadikan template default
      </label>

      {error && <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-300">{error}</p>}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button type="button" onClick={onCancel} className="rounded-xl border border-border px-5 py-2.5 font-medium text-muted hover:text-foreground">
          Batal
        </button>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-accent px-6 py-2.5 font-semibold text-accent-foreground disabled:opacity-60"
        >
          {pending && <Loader2 className="size-4 animate-spin" aria-hidden />}
          Simpan template
        </button>
      </div>
    </form>
  );
}

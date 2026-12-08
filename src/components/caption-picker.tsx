"use client";

import Link from "next/link";
import { useState } from "react";
import { renderCaption, type CaptionTemplate } from "@/lib/caption";
import { shareUrl } from "@/lib/links";
import { CopyButton } from "./copy-button";

export function CaptionPicker({
  templates,
  product,
  shareBase,
}: {
  shareBase: string;
  templates: CaptionTemplate[];
  product: { name: string; price: number | null; slug: string; category: string | null };
}) {
  const initial = templates.find((t) => t.is_default) ?? templates[0];
  const [templateId, setTemplateId] = useState(initial?.id ?? "");
  const tpl = templates.find((t) => t.id === templateId) ?? initial;

  if (!tpl) {
    return (
      <p className="text-sm text-muted">
        Belum ada template.{" "}
        <Link href="/dashboard/caption" className="text-accent hover:underline">
          Buat template caption
        </Link>
      </p>
    );
  }

  const base = { nama: product.name, harga: product.price, kategori: product.category };
  const fb = renderCaption(tpl.body, { ...base, link: shareUrl(product.slug, "fb", shareBase) });
  const wa = renderCaption(tpl.body, { ...base, link: shareUrl(product.slug, "wa", shareBase) });
  // Untuk FB: link ditempel dulu (kartu muncul), lalu teks link dihapus dan diganti caption ini.
  const fbNoLink = renderCaption(tpl.body, { ...base, link: "" }).replace(/\n{3,}/g, "\n\n");

  return (
    <div className="space-y-3">
      <label className="block space-y-1.5">
        <span className="text-sm font-medium">Template</span>
        <select
          value={tpl.id}
          onChange={(e) => setTemplateId(e.target.value)}
          className="w-full rounded-xl border border-border bg-background px-3 py-2.5 text-sm outline-none focus:border-accent"
        >
          {templates.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
              {t.is_default ? " (default)" : ""}
            </option>
          ))}
        </select>
      </label>
      <p className="whitespace-pre-wrap rounded-xl border border-border bg-background p-3 text-sm">{fb}</p>
      <div className="grid grid-cols-2 gap-2">
        <CopyButton text={fb} label="Salin caption FB" toastMessage="Caption FB tersalin" />
        <CopyButton text={wa} label="Salin caption WA" toastMessage="Caption WA tersalin" />
      </div>
      <div className="space-y-2 rounded-xl border border-border bg-background p-3">
        <p className="text-sm font-medium">Posting FB tanpa link di teks</p>
        <ol className="list-decimal space-y-1 pl-5 text-xs text-muted">
          <li>
            Tempel <b>link FB</b> di kolom status, tunggu kartu preview (gambar besar) muncul.
          </li>
          <li>Hapus teks link-nya. Kartu preview tetap ada.</li>
          <li>Tempel caption tanpa link di bawah, lalu posting.</li>
        </ol>
        <div className="grid grid-cols-2 gap-2">
          <CopyButton text={shareUrl(product.slug, "fb", shareBase)} label="1. Salin link FB" />
          <CopyButton text={fbNoLink} label="3. Caption tanpa link" toastMessage="Caption tanpa link tersalin" />
        </div>
      </div>
    </div>
  );
}

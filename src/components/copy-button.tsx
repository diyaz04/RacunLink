"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { toast } from "./toaster";

export function CopyButton({
  text,
  label,
  className = "",
  toastMessage = "Link tersalin",
}: {
  text: string;
  label: string;
  className?: string;
  toastMessage?: string;
}) {
  const [copied, setCopied] = useState(false);

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Fallback untuk browser lama / konteks non-HTTPS
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      ta.remove();
    }
    setCopied(true);
    toast(toastMessage);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <button
      type="button"
      onClick={copy}
      className={`inline-flex items-center justify-center gap-2 rounded-xl border px-3 py-2 text-sm font-medium transition active:scale-[0.98] ${
        copied
          ? "border-accent/50 bg-accent/10 text-accent"
          : "border-border bg-background text-foreground hover:border-accent/40"
      } ${className}`}
    >
      {copied ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
      {copied ? "Tersalin!" : label}
    </button>
  );
}

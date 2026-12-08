import { shareUrl } from "@/lib/links";
import { CopyButton } from "./copy-button";

export function ShareLinks({ slug, base }: { slug: string; base: string }) {
  return (
    <div className="space-y-3">
      <p className="truncate rounded-xl border border-border bg-background px-3 py-2 font-mono text-sm text-muted">
        {shareUrl(slug, undefined, base)}
      </p>
      <div className="grid grid-cols-2 gap-2">
        <CopyButton text={shareUrl(slug, "fb", base)} label="Salin link FB" />
        <CopyButton text={shareUrl(slug, "wa", base)} label="Salin link WA" />
      </div>
    </div>
  );
}

/** Rentang tanggal statistik dalam WIB (format YYYY-MM-DD, inklusif). */
export type DateRange = {
  from: string;
  to: string;
  days: number;
  preset: "7" | "30" | "90" | "custom";
  label: string;
};

export const PRESETS = ["7", "30", "90"] as const;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const MAX_DAYS = 366;

/** Tanggal hari ini di WIB. */
export function todayWib(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(now);
}

export function addDays(day: string, n: number): string {
  const d = new Date(`${day}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

function diffDays(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);
}

function isValidDate(s: string | undefined): s is string {
  if (!s || !DATE_RE.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

const labelFmt = new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
export function formatDay(day: string): string {
  return labelFmt.format(new Date(`${day}T00:00:00Z`));
}

type Params = Record<string, string | string[] | undefined>;
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

/**
 * Baca rentang dari query URL:
 *   ?range=7|30|90          (default 30)
 *   ?from=YYYY-MM-DD&to=YYYY-MM-DD  (custom, maks 366 hari, tidak melewati hari ini)
 */
export function parseRange(params: Params, today: string = todayWib()): DateRange {
  const from = first(params.from);
  const to = first(params.to);

  if (isValidDate(from) && isValidDate(to)) {
    let f = from;
    let t = to > today ? today : to;
    if (f > t) [f, t] = [t, f];
    if (diffDays(f, t) + 1 > MAX_DAYS) f = addDays(t, -(MAX_DAYS - 1));
    return { from: f, to: t, days: diffDays(f, t) + 1, preset: "custom", label: `${formatDay(f)} – ${formatDay(t)}` };
  }

  const r = first(params.range);
  const preset = (PRESETS as readonly string[]).includes(r ?? "") ? (r as "7" | "30" | "90") : "30";
  const days = Number(preset);
  return { from: addDays(today, -(days - 1)), to: today, days, preset, label: `${days} hari terakhir` };
}

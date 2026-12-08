"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2, Search, X } from "lucide-react";

export type FilterValues = { q: string; kategori: string; status: string; sort: string };

const selectCls =
  "w-full min-w-0 rounded-xl border border-border bg-background px-2 py-2.5 text-sm outline-none focus:border-accent sm:px-3";

export function ProductFilters({
  values,
  categories,
}: {
  values: FilterValues;
  categories: { id: string; name: string }[];
}) {
  const router = useRouter();
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  const [q, setQ] = useState(values.q);

  function push(next: Partial<FilterValues>) {
    const merged = { ...values, ...next };
    const params = new URLSearchParams();
    if (merged.q.trim()) params.set("q", merged.q.trim());
    if (merged.kategori) params.set("kategori", merged.kategori);
    if (merged.status) params.set("status", merged.status);
    if (merged.sort && merged.sort !== "terbaru") params.set("sort", merged.sort);
    // Ganti filter → kembali ke halaman 1.
    const qs = params.toString();
    startTransition(() => router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false }));
  }

  // Pencarian dengan debounce 300 ms.
  useEffect(() => {
    if (q === values.q) return;
    const t = setTimeout(() => push({ q }), 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [q]);

  return (
    <div className="grid grid-cols-3 gap-2 lg:grid-cols-[minmax(0,1fr)_auto_auto_auto]">
      <div className="relative col-span-3 lg:col-span-1">
        <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted" aria-hidden />
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cari nama produk…"
          aria-label="Cari nama produk"
          className="w-full rounded-xl border border-border bg-background py-2.5 pr-9 pl-9 text-sm outline-none focus:border-accent"
        />
        {pending ? (
          <Loader2 className="absolute top-1/2 right-3 size-4 -translate-y-1/2 animate-spin text-muted" aria-hidden />
        ) : (
          q && (
            <button
              type="button"
              onClick={() => setQ("")}
              aria-label="Hapus pencarian"
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded p-1 text-muted hover:text-foreground"
            >
              <X className="size-4" aria-hidden />
            </button>
          )
        )}
      </div>
      <select
        aria-label="Filter kategori"
        value={values.kategori}
        onChange={(e) => push({ kategori: e.target.value })}
        className={selectCls}
      >
        <option value="">Semua kategori</option>
        <option value="none">Tanpa kategori</option>
        {categories.map((c) => (
          <option key={c.id} value={c.id}>
            {c.name}
          </option>
        ))}
      </select>
      <select
        aria-label="Filter status"
        value={values.status}
        onChange={(e) => push({ status: e.target.value })}
        className={selectCls}
      >
        <option value="">Semua status</option>
        <option value="aktif">Aktif</option>
        <option value="nonaktif">Nonaktif</option>
        <option value="kedaluwarsa">Kedaluwarsa</option>
      </select>
      <select
        aria-label="Urutkan"
        value={values.sort}
        onChange={(e) => push({ sort: e.target.value })}
        className={selectCls}
      >
        <option value="terbaru">Terbaru</option>
        <option value="klik">Klik terbanyak (30 hari)</option>
        <option value="nama">Nama A–Z</option>
      </select>
    </div>
  );
}

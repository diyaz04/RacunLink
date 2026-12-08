export function StatsMissingNotice() {
  return (
    <p className="rounded-xl border border-yellow-500/30 bg-yellow-500/10 px-4 py-3 text-sm text-yellow-200">
      Statistik belum aktif. Jalankan <code className="font-mono">supabase/migrations/002_stats.sql</code> di Supabase → SQL Editor.
    </p>
  );
}

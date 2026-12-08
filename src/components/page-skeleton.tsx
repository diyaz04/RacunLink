export function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-4" aria-busy="true" aria-label="Memuat">
      <div className="h-8 w-48 rounded-lg bg-card" />
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="h-28 rounded-2xl bg-card" />
        <div className="h-28 rounded-2xl bg-card" />
      </div>
    </div>
  );
}

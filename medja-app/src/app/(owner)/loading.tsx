/** Skeleton shown while an owner page loads (matches the page header + list layout). */
export default function Loading() {
  return (
    <div className="mx-auto max-w-4xl animate-pulse" role="status" aria-busy="true" aria-label="Loading">
      <div className="flex items-center justify-between">
        <div className="h-8 w-40 rounded-lg bg-muted-bg" />
        <div className="h-11 w-32 rounded-full bg-muted-bg" />
      </div>
      <div className="mt-6 h-36 rounded-2xl border border-line bg-white" />
      <div className="mt-8 h-5 w-28 rounded bg-muted-bg" />
      <div className="list mt-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="flex min-h-[60px] items-center gap-3 px-4 py-3">
            <div className="flex-1 space-y-2">
              <div className="h-3.5 w-1/2 rounded bg-muted-bg" />
              <div className="h-3 w-1/3 rounded bg-muted-bg" />
            </div>
            <div className="h-3.5 w-16 rounded bg-muted-bg" />
          </div>
        ))}
      </div>
    </div>
  );
}

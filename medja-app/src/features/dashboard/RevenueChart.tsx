import { formatNaira } from "@/lib/money";

/** Short Naira label for bar tops (full amount is read out to screen readers). */
function shortNaira(kobo: number): string {
  const n = kobo / 100;
  if (n >= 1_000_000) return `₦${(n / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
  if (n >= 1_000) return `₦${Math.round(n / 1_000)}k`;
  return `₦${Math.round(n)}`;
}

/** Simple accessible 6-month revenue bar chart (brand primary bars). */
export function RevenueChart({
  data,
}: {
  data: { label: string; kobo: number }[];
}) {
  const max = Math.max(1, ...data.map((d) => d.kobo));
  const hasAny = data.some((d) => d.kobo > 0);

  return (
    <section className="card p-4" aria-labelledby="revenue-chart-title">
      <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-3">
        <h2 id="revenue-chart-title" className="text-[17px] font-extrabold">Money collected</h2>
        <span className="text-[13px] text-muted">Last 6 months, from paid invoices</span>
      </div>
      {!hasAny ? (
        <p className="py-6 text-center text-[15px] text-muted">
          Nothing collected yet. Paid invoices will show here.
        </p>
      ) : (
        <ul className="flex items-end gap-2" style={{ height: 176 }}>
          {data.map((d) => (
            <li key={d.label} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1">
              <span className="sr-only">{d.label}: {formatNaira(d.kobo)}</span>
              <span aria-hidden="true" className="money whitespace-nowrap text-[13px] font-semibold text-ink">
                {d.kobo > 0 ? shortNaira(d.kobo) : ""}
              </span>
              <div
                aria-hidden="true"
                className="w-full max-w-[56px] rounded-t-md bg-primary"
                style={{ height: `${Math.max(4, (d.kobo / max) * 120)}px` }}
                title={`${d.label}: ${formatNaira(d.kobo)}`}
              />
              <span aria-hidden="true" className="text-[13px] font-semibold text-muted">{d.label}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

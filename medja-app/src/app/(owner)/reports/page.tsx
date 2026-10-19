import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { EmptyState, Naira, PageHeader, SectionTitle, StatTile, labelFor, statusDot } from "@/components/ui";
import { IconChevron } from "@/components/icons";
import { formatNaira } from "@/lib/money";
import { classifyChurn } from "@/features/clients/churn";

const TYPE_LABEL: Record<string, string> = {
  residential: "Residential",
  commercial: "Commercial",
  post_construction: "Post-construction",
};

export default async function ReportsPage() {
  const supabase = await createServerClient();

  const { data: paidInvoices, error: invoicesError } = await supabase
    .from("invoices")
    .select("total_kobo, client_id, clients(name)")
    .eq("status", "paid");

  const { data: jobs, error: jobsError } = await supabase.from("jobs").select("type, value_kobo");
  const { data: expenses, error: expensesError } = await supabase.from("expenses").select("amount_kobo, category");
  const { data: ratings, error: ratingsError } = await supabase.from("ratings").select("stars");

  // Client churn: most recent job per client.
  const { data: clientRows, error: clientsError } = await supabase
    .from("clients")
    .select("id, name, jobs(scheduled_at)");
  if (invoicesError || jobsError || expensesError || ratingsError || clientsError) {
    throw new Error("Couldn't load reports. Check your connection and try again.");
  }
  const churn = classifyChurn(
    (clientRows ?? []).map((c) => {
      const cjobs = (c.jobs as unknown as { scheduled_at: string }[]) ?? [];
      const last = cjobs
        .map((j) => j.scheduled_at)
        .sort()
        .at(-1) ?? null;
      return { clientId: c.id as string, name: c.name as string, lastJobAt: last };
    }),
    new Date(),
  );
  const lapsing = churn
    .filter((c) => c.status !== "active")
    .sort((a, b) => (b.daysSince ?? 9999) - (a.daysSince ?? 9999));

  const revenue = (paidInvoices ?? []).reduce((s, i) => s + i.total_kobo, 0);
  const expenseTotal = (expenses ?? []).reduce((s, e) => s + e.amount_kobo, 0);

  const ratingCount = ratings?.length ?? 0;
  const avgRating =
    ratingCount > 0
      ? (ratings!.reduce((s, r) => s + (r.stars as number), 0) / ratingCount).toFixed(1)
      : null;

  // Expenses by category
  const byCategory = new Map<string, number>();
  for (const e of expenses ?? []) {
    byCategory.set(e.category as string, (byCategory.get(e.category as string) ?? 0) + e.amount_kobo);
  }

  // Revenue by service type (from job values)
  const byType = new Map<string, number>();
  for (const j of jobs ?? []) {
    byType.set(j.type, (byType.get(j.type) ?? 0) + (j.value_kobo ?? 0));
  }
  const typeMax = Math.max(1, ...byType.values());

  // Top clients by paid invoice value
  const byClient = new Map<string, number>();
  for (const i of paidInvoices ?? []) {
    const name = (i.clients as unknown as { name: string } | null)?.name ?? "Unknown client";
    byClient.set(name, (byClient.get(name) ?? 0) + i.total_kobo);
  }
  const topClients = [...byClient.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5);

  const typeRows = [...byType.entries()].sort((a, b) => b[1] - a[1]);
  const categoryRows = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title="Reports" subtitle="All time, from paid invoices, jobs and expenses." />

      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <StatTile label="Revenue (paid)" value={formatNaira(revenue)} tone="green" />
        <StatTile label="Expenses" value={formatNaira(expenseTotal)} tone="amber" />
        <StatTile label="Net" value={formatNaira(revenue - expenseTotal)} />
        <StatTile label="Average rating" value={avgRating ? `${avgRating} / 5` : "No ratings"} />
      </div>

      <SectionTitle title="Revenue by service type" detail="From job values" />
      {typeRows.length === 0 ? (
        <EmptyState title="No jobs yet" hint="Book a job to see which services bring in the most." action={{ href: "/jobs/new", label: "Book a job" }} />
      ) : (
        <div className="card flex flex-col gap-4 p-4">
          {typeRows.map(([type, kobo]) => (
            <div key={type}>
              <div className="mb-1.5 flex flex-wrap items-baseline justify-between gap-x-3 text-[15px]">
                <span className="font-semibold">{TYPE_LABEL[type] ?? labelFor(type)}</span>
                <span className="whitespace-nowrap font-bold"><Naira kobo={kobo} /></span>
              </div>
              <div className="h-3 overflow-hidden rounded-full bg-muted-bg" aria-hidden="true">
                <div className={`h-full rounded-full ${statusDot(type)}`} style={{ width: `${(kobo / typeMax) * 100}%` }} />
              </div>
            </div>
          ))}
        </div>
      )}

      <SectionTitle title="Top clients" detail="By paid invoices" />
      {topClients.length === 0 ? (
        <EmptyState title="No paid invoices yet" hint="Your best-paying clients will show here." action={{ href: "/money", label: "Go to Money" }} />
      ) : (
        <ol className="list">
          {topClients.map(([name, kobo], i) => (
            <li key={name} className="flex min-h-[52px] items-center gap-3 px-4 py-3 text-[15px]">
              <span className="w-5 shrink-0 text-[13px] font-bold text-muted">{i + 1}</span>
              <span className="min-w-0 flex-1 truncate font-bold">{name}</span>
              <span className="whitespace-nowrap font-bold"><Naira kobo={kobo} /></span>
            </li>
          ))}
        </ol>
      )}

      <SectionTitle title="Clients to win back" detail={lapsing.length ? `${lapsing.length}` : undefined} />
      {lapsing.length === 0 ? (
        <EmptyState title="No one to chase" hint="Every client has had a clean recently." />
      ) : (
        <ul className="list">
          {lapsing.map((c) => (
            <li key={c.clientId}>
              <Link href={`/clients/${c.clientId}`} className="list-row">
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{c.name}</span>
                  <span className="block text-[13px] text-muted">
                    {c.daysSince === null ? "No jobs yet" : `${c.daysSince} days since last job`}
                  </span>
                </span>
                <span className="flex items-center gap-1.5 text-[13px] font-bold">
                  <span aria-hidden="true" className={`h-2 w-2 rounded-full ${statusDot(c.status === "churned" ? "overdue" : "pending")}`} />
                  {c.status === "churned" ? "Lapsed" : "At risk"}
                </span>
                <IconChevron className="h-4 w-4 shrink-0 text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <SectionTitle title="Expenses by category" />
      {categoryRows.length === 0 ? (
        <EmptyState title="No expenses logged yet" hint="Log fuel, supplies and wages to see where money goes." action={{ href: "/money/expenses", label: "Log an expense" }} />
      ) : (
        <ul className="list">
          {categoryRows.map(([cat, kobo]) => (
            <li key={cat} className="flex min-h-[52px] items-center justify-between gap-3 px-4 py-3 text-[15px]">
              <span className="min-w-0 truncate">{labelFor(cat)}</span>
              <span className="whitespace-nowrap font-bold"><Naira kobo={kobo} /></span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

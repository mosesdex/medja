import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { EmptyState, Naira, PageHeader, SectionTitle, StatTile, StatusText } from "@/components/ui";
import { IconChevron, IconPlus } from "@/components/icons";
import { formatNaira } from "@/lib/money";
import { outstandingKobo } from "@/features/invoices/balance";

const SECTIONS = [
  { href: "/money/overdue", label: "Receivables", hint: "Who owes what" },
  { href: "/money/quotes", label: "Quotes", hint: "Price a job" },
  { href: "/money/contracts", label: "Contracts", hint: "Repeat cleans" },
  { href: "/money/expenses", label: "Expenses", hint: "Money out" },
];

export default async function MoneyPage() {
  const supabase = await createServerClient();
  const monthStart = new Date();
  monthStart.setDate(1);
  monthStart.setHours(0, 0, 0, 0);
  const monthName = monthStart.toLocaleDateString("en-NG", { month: "long" });

  const [{ data: invoices, error }, { data: templates }, { data: unpaid }, { data: paidThisMonth }] = await Promise.all([
    supabase
      .from("invoices")
      .select("id, number, total_kobo, deposit_kobo, status, created_at, clients(name)")
      .order("created_at", { ascending: false })
      .limit(25),
    supabase.from("quote_templates").select("label, floor_kobo").order("position"),
    // Outstanding covers every unpaid invoice, not just the 25 listed, net of part-payments.
    supabase
      .from("invoices")
      .select("total_kobo, deposit_kobo, status, payments(amount_kobo, status)")
      .neq("status", "paid"),
    // Same rule as the phone app: paid invoices raised this month.
    supabase
      .from("invoices")
      .select("total_kobo")
      .eq("status", "paid")
      .gte("created_at", monthStart.toISOString()),
  ]);
  if (error) throw new Error("Couldn't load invoices. Check your connection and try again.");

  const collected = (paidThisMonth ?? []).reduce((s, i) => s + i.total_kobo, 0);
  const outstanding = outstandingKobo(unpaid ?? []);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title="Money"
        actions={<Link href="/money/invoices/new" className="btn-primary rounded-full"><IconPlus className="h-4 w-4" />New invoice</Link>}
      />

      <div className="grid grid-cols-2 gap-3">
        <StatTile label={`Collected in ${monthName}`} value={formatNaira(collected)} tone="green" />
        <Link href="/money/overdue" className="rounded-2xl transition-opacity hover:opacity-90" aria-label={`Outstanding ${formatNaira(outstanding)}. Open receivables`}>
          <StatTile label="Outstanding" value={formatNaira(outstanding)} tone={outstanding > 0 ? "amber" : "default"} />
        </Link>
      </div>

      <nav aria-label="Money sections" className="mt-4 grid grid-cols-2 gap-2 md:grid-cols-4">
        {SECTIONS.map((s) => (
          <Link key={s.href} href={s.href} className="card flex min-h-[60px] items-center justify-between gap-2 px-4 py-3 transition-colors hover:border-primary">
            <span>
              <span className="block font-bold">{s.label}</span>
              <span className="block text-[13px] text-muted">{s.hint}</span>
            </span>
            <IconChevron className="h-4 w-4 shrink-0 text-muted" />
          </Link>
        ))}
      </nav>

      <SectionTitle title="Recent invoices" detail={invoices?.length ? `Latest ${invoices.length}` : undefined} />
      {!invoices?.length ? (
        <EmptyState
          title="No invoices yet"
          hint="Create one from a finished job, or from scratch."
          action={{ href: "/money/invoices/new", label: "New invoice" }}
        />
      ) : (
        <ul className="list">
          {invoices.map((i) => {
            const client = i.clients as unknown as { name: string } | null;
            return (
              <li key={i.id}>
                <Link href={`/money/invoices/${i.id}`} className="list-row">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{client?.name ?? "Client"}</span>
                    <span className="block text-[13px] text-muted">
                      {i.number} · {new Date(i.created_at).toLocaleDateString("en-NG", { day: "numeric", month: "short" })}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-0.5">
                    <span className="text-[15px] font-bold"><Naira kobo={i.total_kobo} /></span>
                    <StatusText value={i.status} />
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {templates?.length ? (
        <>
          <SectionTitle title="Price guide" detail="Used by Quick add on quotes" />
          <ul className="list">
            {templates.map((t) => (
              <li key={t.label} className="flex min-h-[52px] items-center justify-between gap-3 px-4 py-3 text-[15px]">
                <span>{t.label}</span>
                <span className="money font-semibold text-muted">
                  {t.floor_kobo > 0 ? `from ${formatNaira(t.floor_kobo)}` : "Custom quote"}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </div>
  );
}

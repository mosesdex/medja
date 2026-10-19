import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { StatTile, EmptyState, PageHeader, Naira, SectionTitle, StatusText } from "@/components/ui";
import { formatNaira } from "@/lib/money";
import { waLink } from "@/lib/whatsapp";
import { agingBucket, AGING_LABELS, type AgingBucket } from "@/features/invoices/aging";
import { balanceKobo } from "@/features/invoices/balance";

const ORDER: AgingBucket[] = ["60+", "31-60", "1-30", "current"];

export default async function OverduePage() {
  const supabase = await createServerClient();

  const { data: invoices, error } = await supabase
    .from("invoices")
    .select("id, number, total_kobo, deposit_kobo, status, due_at, created_at, clients(name, phone), payments(amount_kobo, status)")
    .neq("status", "paid")
    .order("due_at", { ascending: true });
  if (error) throw new Error("Couldn't load receivables. Check your connection and try again.");

  const now = new Date();
  const rows = (invoices ?? []).map((i) => {
    const client = i.clients as unknown as { name: string; phone: string | null } | null;
    const balance = balanceKobo(i);
    const due = (i.due_at as string | null) ?? null;
    return {
      id: i.id as string,
      number: i.number as string,
      clientName: client?.name ?? "Client",
      phone: client?.phone ?? null,
      balance,
      bucket: agingBucket(due, now),
    };
  });

  const byBucket: Record<string, number> = { current: 0, "1-30": 0, "31-60": 0, "60+": 0 };
  for (const r of rows) byBucket[r.bucket] += r.balance;
  const totalKobo = rows.reduce((s, r) => s + r.balance, 0);
  const overdueKobo = totalKobo - byBucket.current;

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        back={{ href: "/money", label: "Money" }}
        title="Receivables"
        subtitle="Who owes you, oldest first."
      />

      {rows.length === 0 ? (
        <EmptyState
          title="Nothing outstanding"
          hint="Every invoice is paid."
          action={{ href: "/money/invoices/new", label: "New invoice" }}
        />
      ) : (
        <>
          <div className="card p-4 sm:p-5">
            <div className="text-[15px] font-semibold text-muted">Total owed to you</div>
            <div className="mt-1 whitespace-nowrap text-3xl font-extrabold text-amber sm:text-4xl">
              <Naira kobo={totalKobo} />
            </div>
            <div className="mt-1 text-[13px] text-muted">
              {rows.length} unpaid {rows.length === 1 ? "invoice" : "invoices"}
            </div>
          </div>

          <div className="mt-3 grid grid-cols-2 gap-3">
            <StatTile label="Overdue" value={formatNaira(overdueKobo)} tone={overdueKobo > 0 ? "amber" : "default"} />
            <StatTile label="60+ days late" value={formatNaira(byBucket["60+"])} tone={byBucket["60+"] > 0 ? "amber" : "default"} />
          </div>

          {ORDER.filter((b) => rows.some((r) => r.bucket === b)).map((bucket) => (
            <section key={bucket}>
              <SectionTitle
                title={bucket === "current" ? AGING_LABELS[bucket] : `${AGING_LABELS[bucket]} late`}
                detail={<Naira kobo={byBucket[bucket]} />}
              />
              <ul className="list">
                {rows
                  .filter((r) => r.bucket === bucket)
                  .map((r) => {
                    const wa =
                      r.phone &&
                      waLink(
                        r.phone,
                        `Hello ${r.clientName}, a friendly reminder that invoice ${r.number} (${formatNaira(r.balance)}) is outstanding. You can pay by card, transfer or USSD. Thank you.`,
                      );
                    return (
                      <li key={r.id} className="flex items-center">
                        <Link href={`/money/invoices/${r.id}`} className="list-row min-w-0 flex-1">
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-bold">{r.clientName}</span>
                            <span className="block text-[13px] text-muted">{r.number}</span>
                          </span>
                          <span className="flex flex-col items-end gap-0.5">
                            <span className="whitespace-nowrap text-[15px] font-bold"><Naira kobo={r.balance} /></span>
                            {bucket !== "current" ? <StatusText value="overdue" /> : null}
                          </span>
                        </Link>
                        {wa && (
                          <a
                            href={wa}
                            target="_blank"
                            rel="noopener"
                            className="btn-outline btn-sm mr-3 min-h-[44px] shrink-0"
                            aria-label={`Remind ${r.clientName} on WhatsApp`}
                          >
                            Remind
                          </a>
                        )}
                      </li>
                    );
                  })}
              </ul>
            </section>
          ))}
        </>
      )}
    </div>
  );
}

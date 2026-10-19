import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { Naira, EmptyState, PageHeader, SectionTitle, StatusText } from "@/components/ui";
import { IconPlus } from "@/components/icons";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function ContractsPage() {
  const supabase = await createServerClient();
  const { data: contracts, error } = await supabase
    .from("contracts")
    .select("id, title, weekdays, monthly_kobo, billing_day, active, clients(name)")
    .order("created_at", { ascending: false });
  if (error) throw new Error("Couldn't load contracts. Check your connection and try again.");

  const recurring = (contracts ?? [])
    .filter((c) => c.active)
    .reduce((s, c) => s + c.monthly_kobo, 0);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        back={{ href: "/money", label: "Money" }}
        title="Contracts"
        subtitle="Repeat cleans, billed monthly."
        actions={<Link href="/money/contracts/new" className="btn-primary rounded-full"><IconPlus className="h-4 w-4" />New contract</Link>}
      />

      {!contracts?.length ? (
        <EmptyState
          title="No contracts yet"
          hint="A contract books repeat jobs on set days and raises a monthly invoice for you."
          action={{ href: "/money/contracts/new", label: "New contract" }}
        />
      ) : (
        <>
          <div className="card flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 p-4">
            <span className="text-[15px] font-semibold text-muted">Active contracts bring in</span>
            <span className="whitespace-nowrap text-2xl font-extrabold text-accent">
              <Naira kobo={recurring} />
              <span className="text-[15px] font-bold text-muted"> a month</span>
            </span>
          </div>

          <SectionTitle title="All contracts" detail={`${contracts.length}`} />
          <ul className="list">
            {contracts.map((c) => {
              const client = c.clients as unknown as { name: string } | null;
              const days = (c.weekdays as number[]).map((d) => DAY_NAMES[d]).join(" ");
              return (
                <li key={c.id} className="flex min-h-[60px] items-center gap-3 px-4 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{c.title}</span>
                    <span className="block text-[13px] text-muted">
                      {client?.name ?? "Client"} · {days} · invoiced on day {c.billing_day}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-0.5">
                    <span className="whitespace-nowrap text-[15px] font-bold">
                      <Naira kobo={c.monthly_kobo} />
                      <span className="text-[13px] font-semibold text-muted">/mo</span>
                    </span>
                    {!c.active ? <StatusText value="paused" /> : null}
                  </span>
                </li>
              );
            })}
          </ul>
        </>
      )}
      <p className="hint mt-4">
        Medja books contract jobs 14 days ahead and raises each monthly invoice
        on the contract&apos;s billing day.
      </p>
    </div>
  );
}

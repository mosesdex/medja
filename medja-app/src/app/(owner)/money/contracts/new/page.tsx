import { createServerClient } from "@/lib/supabase/server";
import { createContract } from "@/features/contracts/actions";
import { EmptyState, PageHeader } from "@/components/ui";
import { ClientSitePicker, type ClientWithSites } from "@/components/ClientSitePicker";
import { SubmitButton } from "@/components/SubmitButton";

const DAYS = [
  { v: 1, l: "Mon" },
  { v: 2, l: "Tue" },
  { v: 3, l: "Wed" },
  { v: 4, l: "Thu" },
  { v: 5, l: "Fri" },
  { v: 6, l: "Sat" },
  { v: 0, l: "Sun" },
];

export default async function NewContractPage() {
  const supabase = await createServerClient();
  const { data: clients } = await supabase
    .from("clients")
    .select("id, name, client_sites(id, label)")
    .order("name");

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader back={{ href: "/money/contracts", label: "Contracts" }} title="New contract" subtitle="Repeat jobs on set days, billed monthly." />
      {!clients?.length ? (
        <EmptyState title="Add a client first" hint="Contracts need a client." action={{ href: "/clients/new", label: "Add a client" }} />
      ) : (
        <form action={createContract} className="card flex flex-col gap-4 p-4 sm:p-5">
          <div>
            <label htmlFor="ct-title" className="label">Title</label>
            <input id="ct-title" name="title" required className="field" placeholder="e.g. Halogen HQ daily clean" />
          </div>
          <ClientSitePicker clients={clients as unknown as ClientWithSites[]} idPrefix="ct" />
          <fieldset>
            <legend className="label">Days</legend>
            <div className="flex flex-wrap gap-2">
              {DAYS.map((d) => (
                <label key={d.v} className="relative cursor-pointer">
                  <input
                    type="checkbox"
                    name="weekdays"
                    value={d.v}
                    defaultChecked={d.v >= 1 && d.v <= 5}
                    className="peer sr-only"
                  />
                  <span className="inline-flex min-h-[44px] min-w-[52px] items-center justify-center rounded-xl border border-line bg-white px-3 text-sm font-semibold text-muted transition-colors peer-checked:border-primary peer-checked:bg-primary peer-checked:text-white peer-focus-visible:ring-2 peer-focus-visible:ring-primary peer-focus-visible:ring-offset-2">
                    {d.l}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ct-time" className="label">Time</label>
              <input id="ct-time" name="time_of_day" type="time" defaultValue="08:00" className="field" />
            </div>
            <div>
              <label htmlFor="ct-bill" className="label">Billing day</label>
              <input id="ct-bill" name="billing_day" type="number" inputMode="numeric" min="1" max="28" defaultValue="1" aria-describedby="ct-bill-hint" className="field" />
            </div>
          </div>
          <p id="ct-bill-hint" className="hint -mt-2">Day of the month the invoice is raised (1 to 28).</p>
          <div>
            <label htmlFor="ct-amount" className="label">Monthly amount (₦)</label>
            <input id="ct-amount" name="monthly_naira" type="number" inputMode="numeric" min="0" step="1000" className="field money" placeholder="180000" />
          </div>
          <SubmitButton className="btn-primary w-full" pendingLabel="Creating…">Create contract</SubmitButton>
        </form>
      )}
    </div>
  );
}

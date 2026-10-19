import { createServerClient } from "@/lib/supabase/server";
import { createJob } from "@/features/jobs/actions";
import { EmptyState, PageHeader } from "@/components/ui";
import { ClientSitePicker, type ClientWithSites } from "@/components/ClientSitePicker";
import { SubmitButton } from "@/components/SubmitButton";

export default async function NewJobPage() {
  const supabase = await createServerClient();
  const { data: clients } = await supabase
    .from("clients")
    .select("id, name, client_sites(id, label)")
    .order("name");

  return (
    <div className="mx-auto max-w-lg">
      <PageHeader back={{ href: "/jobs", label: "Jobs" }} title="New job" />
      {!clients?.length ? (
        <EmptyState
          title="Add a client first"
          hint="You need at least one client before booking a job."
          action={{ href: "/clients/new", label: "Add a client" }}
        />
      ) : (
        <form action={createJob} className="card flex flex-col gap-4 p-4 sm:p-5">
          <ClientSitePicker clients={clients as unknown as ClientWithSites[]} idPrefix="job" />
          <div>
            <label htmlFor="job-type" className="label">Job type</label>
            <select id="job-type" name="type" required className="field" defaultValue="residential">
              <option value="residential">Residential</option>
              <option value="commercial">Commercial</option>
              <option value="post_construction">Post-construction</option>
            </select>
          </div>
          <div>
            <label htmlFor="job-when" className="label">Date and time</label>
            <input id="job-when" name="scheduled_at" type="datetime-local" required className="field" />
          </div>
          <div>
            <label htmlFor="job-value" className="label">Price (₦)</label>
            <input id="job-value" name="value_naira" type="number" inputMode="numeric" min="0" step="500" className="field money" placeholder="55000" />
          </div>
          <div>
            <label htmlFor="job-notes" className="label">Notes <span className="font-normal text-muted">(optional)</span></label>
            <textarea id="job-notes" name="notes" rows={2} className="field" placeholder="Anything the team should know" />
          </div>
          <SubmitButton className="btn-primary w-full" pendingLabel="Booking…">Book job</SubmitButton>
        </form>
      )}
    </div>
  );
}

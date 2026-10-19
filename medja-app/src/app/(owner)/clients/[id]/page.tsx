import { SubmitButton } from "@/components/SubmitButton";
import Link from "next/link";
import { notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { addSite, updateClientNotes } from "@/features/clients/actions";
import { EmptyState, Naira, PageHeader, SectionTitle, StatTile, StatusText, labelFor, statusDot } from "@/components/ui";
import { formatNaira } from "@/lib/money";
import { waLink } from "@/lib/whatsapp";
import { rollupBySite } from "@/features/clients/rollup";
import { outstandingKobo } from "@/features/invoices/balance";

const optional = <span className="font-normal text-muted">(optional)</span>;

export default async function ClientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerClient();

  const { data: client } = await supabase
    .from("clients")
    .select("id, name, phone, kind, notes")
    .eq("id", id)
    .maybeSingle();
  if (!client) notFound();

  const { data: sites, error: sitesError } = await supabase
    .from("client_sites")
    .select("id, label, address, access_note")
    .eq("client_id", id);

  const { data: jobs, error: jobsError } = await supabase
    .from("jobs")
    .select("id, type, status, scheduled_at, value_kobo")
    .eq("client_id", id)
    .order("scheduled_at", { ascending: false })
    .limit(10);

  // All jobs (site + value + status) for the per-site rollup.
  const { data: allJobs, error: allJobsError } = await supabase
    .from("jobs")
    .select("site_id, value_kobo, status")
    .eq("client_id", id);
  const siteRollup = new Map(
    rollupBySite(
      (allJobs ?? []).map((j) => ({
        siteId: j.site_id as string | null,
        valueKobo: j.value_kobo as number | null,
        status: j.status as string,
      })),
    ).map((r) => [r.siteId, r]),
  );

  const { data: invoices, error: invoicesError } = await supabase
    .from("invoices")
    .select("total_kobo, deposit_kobo, status, payments(amount_kobo, status)")
    .eq("client_id", id);
  if (sitesError || jobsError || allJobsError || invoicesError) {
    throw new Error("Couldn't load this client. Check your connection and try again.");
  }
  const lifetimeKobo = (invoices ?? [])
    .filter((i) => i.status === "paid")
    .reduce((s, i) => s + i.total_kobo, 0);
  const outstandingTotal = outstandingKobo(invoices ?? []);

  const wa = client.phone
    ? waLink(client.phone, `Hello ${client.name}, `)
    : null;

  const notes = (client as { notes: string | null }).notes;
  const siteCount = sites?.length ?? 0;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        back={{ href: "/clients", label: "Clients" }}
        title={client.name}
        subtitle={
          <span className="flex flex-wrap items-center gap-x-2">
            <span>{client.phone ?? "No phone number"}</span>
            <span aria-hidden="true">·</span>
            <StatusText value={client.kind} className="text-[13px]" />
          </span>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3">
        <StatTile label="Lifetime value" value={formatNaira(lifetimeKobo)} tone="green" />
        <StatTile label="Outstanding" value={formatNaira(outstandingTotal)} tone={outstandingTotal > 0 ? "amber" : "default"} />
      </div>

      {wa && (
        <a href={wa} target="_blank" rel="noopener" className="btn-outline mb-4 w-full">
          Message on WhatsApp
          <span className="sr-only"> (opens WhatsApp)</span>
        </a>
      )}

      <details className="card mb-2 px-4 py-2" {...(notes ? { open: true } : {})}>
        <summary className="flex min-h-[44px] cursor-pointer items-center text-[17px] font-extrabold">Notes</summary>
        <form action={updateClientNotes} className="mt-2 flex flex-col gap-3 pb-2">
          <input type="hidden" name="client_id" value={client.id} />
          <div>
            <label htmlFor="client-notes" className="label">Notes about this client</label>
            <textarea
              id="client-notes"
              name="notes"
              rows={3}
              defaultValue={notes ?? ""}
              placeholder="Preferences, access, anything to remember"
              aria-describedby="client-notes-hint"
              className="field min-h-[96px] py-3"
            />
            <p id="client-notes-hint" className="hint">Only your team can see these notes.</p>
          </div>
          <SubmitButton className="btn-primary w-full" pendingLabel="Saving…">Save notes</SubmitButton>
        </form>
      </details>

      <section>
        <SectionTitle title="Sites" detail={siteCount > 1 ? `${siteCount} sites` : undefined} />
        <ul className="list">
          {sites?.map((s) => {
            const r = siteRollup.get(s.id);
            return (
              <li key={s.id} className="flex min-h-[60px] items-start gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <div className="truncate font-bold">{s.label}</div>
                  <div className="text-[13px] text-muted">{s.address ?? "No address"}</div>
                  {s.access_note && (
                    <div className="mt-1 text-[15px]">
                      <span className="text-muted">Access:</span> {s.access_note}
                    </div>
                  )}
                </div>
                {r && (
                  <div className="shrink-0 text-right">
                    <div className="money whitespace-nowrap font-bold">{formatNaira(r.valueKobo)}</div>
                    <div className="whitespace-nowrap text-[13px] text-muted">
                      {r.jobs} job{r.jobs === 1 ? "" : "s"} · {r.completed} done
                    </div>
                  </div>
                )}
              </li>
            );
          })}
          <li>
            <details className="px-4 py-2">
              <summary className="flex min-h-[44px] cursor-pointer items-center text-[15px] font-semibold text-primary">
                Add a site
              </summary>
              <form action={addSite} className="mt-2 flex flex-col gap-3 pb-2">
                <input type="hidden" name="client_id" value={client.id} />
                <div>
                  <label htmlFor="site-label" className="label">Site name</label>
                  <input id="site-label" name="label" required placeholder="e.g. Lekki home" className="field" />
                </div>
                <div>
                  <label htmlFor="site-address" className="label">Address {optional}</label>
                  <input id="site-address" name="address" placeholder="12 Admiralty Way, Lekki" className="field" autoComplete="street-address" />
                </div>
                <div>
                  <label htmlFor="site-access" className="label">Access note {optional}</label>
                  <input id="site-access" name="access_note" placeholder="Gateman Sunday, call on arrival" className="field" />
                </div>
                <SubmitButton className="btn-primary w-full" pendingLabel="Adding…">Add site</SubmitButton>
              </form>
            </details>
          </li>
        </ul>
      </section>

      <section>
        <SectionTitle title="Recent jobs" />
        {!jobs?.length ? (
          <EmptyState title="No jobs yet" hint="Jobs you book for this client will show here." action={{ href: "/jobs/new", label: "Book a job" }} />
        ) : (
          <ul className="list">
            {jobs.map((j) => (
              <li key={j.id}>
                <Link href={`/jobs/${j.id}`} className="list-row">
                  <span className={`h-2 w-2 shrink-0 rounded-full ${statusDot(j.status)}`} aria-hidden="true" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{labelFor(j.type)}</span>
                    <span className="block text-[13px] text-muted">
                      {new Date(j.scheduled_at).toLocaleDateString("en-NG", {
                        day: "numeric",
                        month: "short",
                      })}
                    </span>
                  </span>
                  <span className="flex flex-col items-end gap-0.5">
                    <span className="whitespace-nowrap text-[15px] font-bold"><Naira kobo={j.value_kobo} /></span>
                    <StatusText value={j.status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

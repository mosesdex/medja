import Link from "next/link";
import { notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { Naira, PageHeader, SectionTitle, StatusText, labelFor } from "@/components/ui";
import { Checklist } from "@/features/jobs/Checklist";
import { AssignControl } from "@/features/dispatch/AssignControl";
import { StatusControl } from "@/features/jobs/StatusControl";
import { JobEditControls } from "@/features/jobs/JobEditControls";
import { getJobPhotos } from "@/features/field/photos";
import { waLink } from "@/lib/whatsapp";
import { deriveRatingToken, ratingTokenHash } from "@/lib/rating-token";

export default async function JobCardPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createServerClient();

  const { data: job, error: jobError } = await supabase
    .from("jobs")
    .select(
      "id, company_id, type, status, scheduled_at, value_kobo, notes, clients(name, phone), client_sites(label, address, access_note)",
    )
    .eq("id", id)
    .maybeSingle();
  if (jobError) throw new Error("Couldn't load this job. Check your connection and try again.");
  if (!job) notFound();

  const { data: items, error: itemsError } = await supabase
    .from("job_checklist_items")
    .select("id, label, done")
    .eq("job_id", id)
    .order("position");

  const { data: allStaff, error: staffError } = await supabase
    .from("staff_profiles")
    .select("id, name")
    .order("name");
  const { data: assigned, error: assignedError } = await supabase
    .from("job_assignments")
    .select("staff_id")
    .eq("job_id", id);
  if (itemsError || staffError || assignedError) {
    throw new Error("Couldn't load this job. Check your connection and try again.");
  }
  const assignedIds = (assigned ?? []).map((a) => a.staff_id as string);

  const photos = await getJobPhotos(id);
  const beforePhotos = photos.filter((p) => p.kind === "before");
  const afterPhotos = photos.filter((p) => p.kind === "after");

  const client = job.clients as unknown as {
    name: string;
    phone: string | null;
  } | null;
  const site = job.client_sites as unknown as {
    label: string;
    address: string | null;
    access_note: string | null;
  } | null;

  const scheduledDate = new Date(job.scheduled_at);
  const when = scheduledDate.toLocaleString("en-NG", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  const pad = (n: number) => String(n).padStart(2, "0");
  const scheduledLocal = `${scheduledDate.getFullYear()}-${pad(scheduledDate.getMonth() + 1)}-${pad(scheduledDate.getDate())}T${pad(scheduledDate.getHours())}:${pad(scheduledDate.getMinutes())}`;

  const isDone = ["done", "invoiced", "paid"].includes(job.status);
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "";

  // Secret rating link (migration 0025): derive the token, record its hash so the
  // public rating page accepts it, and only include the link if that worked.
  // RLS lets owners and supervisors write it; for anyone else the link is left out.
  let rateUrl: string | null = null;
  const linkSecret = process.env.AUTH_JWT_SECRET;
  if (isDone && appUrl && linkSecret) {
    const token = deriveRatingToken(linkSecret, id);
    const { error: tokenError } = await supabase
      .from("job_rating_tokens")
      .upsert(
        { job_id: id, company_id: (job as { company_id: string }).company_id, token_hash: ratingTokenHash(token) },
        { onConflict: "job_id" },
      );
    if (!tokenError) rateUrl = `${appUrl}/rate/${token}`;
  }
  const wa =
    client?.phone &&
    waLink(
      client.phone,
      isDone
        ? `Hello ${client.name}, your cleaning job (${when}) is complete. Thank you for choosing us!` +
            (afterPhotos.length
              ? `\n\nAfter photos:\n${afterPhotos.map((p) => p.url).join("\n")}`
              : "") +
            (rateUrl ? `\n\nPlease rate us: ${rateUrl}` : "")
        : `Hello ${client.name}, this is an update on your cleaning job scheduled ${when}.`,
    );

  // One clear next action: move the job on while it's live; invoice it once it's done.
  const invoiceIsNext = job.status === "done";
  const waLabel = isDone ? "Send completion on WhatsApp" : "WhatsApp client";

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        back={{ href: "/jobs", label: "Jobs" }}
        title={client?.name ?? "Job"}
        subtitle={
          <>
            {labelFor(job.type)} · {when} · <StatusText value={job.status} className="text-[15px]" />
          </>
        }
      />

      <div className="no-print mb-6 flex flex-col gap-2">
        <StatusControl jobId={id} status={job.status} />
        {invoiceIsNext ? (
          <Link href={`/money/invoices/new?job=${id}`} className="btn-primary w-full">
            Create invoice
          </Link>
        ) : null}
        <div className="flex flex-col gap-2 sm:flex-row">
          {wa && (
            <a href={wa} target="_blank" rel="noopener" className="btn-outline flex-1">
              {waLabel}
              <span className="sr-only"> (opens WhatsApp)</span>
            </a>
          )}
          {!invoiceIsNext ? (
            <Link href={`/money/invoices/new?job=${id}`} className="btn-outline flex-1">
              Create invoice
            </Link>
          ) : null}
        </div>
      </div>

      <SectionTitle title="Details" />
      <dl className="list">
        <Row k="When" v={when} />
        <Row k="Site" v={site?.label ?? "No site set"} />
        {site?.address && <Row k="Address" v={site.address} />}
        {site?.access_note && <Row k="Access" v={site.access_note} />}
        <Row k="Value" v={<Naira kobo={job.value_kobo} />} />
        {job.notes && <Row k="Notes" v={job.notes} />}
      </dl>

      <div className="mt-6">
        <AssignControl
          jobId={id}
          allStaff={(allStaff ?? []) as { id: string; name: string }[]}
          assignedIds={assignedIds}
        />
      </div>

      {items && items.length > 0 && (
        <div className="mt-6">
          <Checklist jobId={id} items={items} />
        </div>
      )}

      {photos.length > 0 && (
        <section>
          <SectionTitle title="Photos" />
          <div className="card p-4">
            {beforePhotos.length > 0 && (
              <>
                <h3 className="mb-2 text-[13px] font-semibold text-muted">Before</h3>
                <div className={`grid grid-cols-3 gap-2 ${afterPhotos.length ? "mb-4" : ""}`}>
                  {beforePhotos.map((p, i) => (
                    <a key={i} href={p.url} target="_blank" rel="noopener" className="block rounded-lg">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.url}
                        alt={`Before photo ${i + 1}, ${client?.name ?? "job"}`}
                        className="aspect-square w-full rounded-lg object-cover"
                      />
                    </a>
                  ))}
                </div>
              </>
            )}
            {afterPhotos.length > 0 && (
              <>
                <h3 className="mb-2 text-[13px] font-semibold text-muted">After</h3>
                <div className="grid grid-cols-3 gap-2">
                  {afterPhotos.map((p, i) => (
                    <a key={i} href={p.url} target="_blank" rel="noopener" className="block rounded-lg">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={p.url}
                        alt={`After photo ${i + 1}, ${client?.name ?? "job"}`}
                        className="aspect-square w-full rounded-lg object-cover"
                      />
                    </a>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}

      <div className="no-print mt-6">
        <JobEditControls jobId={id} scheduledLocal={scheduledLocal} notes={job.notes ?? ""} />
      </div>
    </div>
  );
}

function Row({ k, v }: { k: string; v: React.ReactNode }) {
  return (
    <div className="flex min-h-[52px] items-start justify-between gap-4 px-4 py-3">
      <dt className="shrink-0 text-[15px] text-muted">{k}</dt>
      <dd className="min-w-0 break-words text-right text-[15px] font-semibold">{v}</dd>
    </div>
  );
}

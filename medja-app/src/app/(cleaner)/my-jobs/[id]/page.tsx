import { notFound } from "next/navigation";
import { createServerClient } from "@/lib/supabase/server";
import { getMember } from "@/lib/auth";
import { Checklist } from "@/features/jobs/Checklist";
import { FieldActions } from "@/features/field/FieldActions";
import { PageHeader, StatusText, labelFor } from "@/components/ui";
import { PhotoUpload } from "@/features/field/PhotoUpload";

export default async function CleanerJobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const member = await getMember();
  const supabase = await createServerClient();

  // Cleaners can't read the jobs table; my_jobs has only their own, no prices.
  const { data: job } = await supabase
    .from("my_jobs")
    .select("id, type, status, scheduled_at, clients(name), client_sites(label, address, access_note)")
    .eq("id", id)
    .maybeSingle();
  if (!job) notFound();

  const { data: items } = await supabase
    .from("job_checklist_items")
    .select("id, label, done")
    .eq("job_id", id)
    .order("position");

  const client = job.clients as unknown as { name: string } | null;
  const site = job.client_sites as unknown as {
    label: string;
    address: string | null;
    access_note: string | null;
  } | null;
  const when = new Date(job.scheduled_at);

  return (
    <div>
      <PageHeader
        back={{ href: "/my-jobs", label: "My jobs" }}
        title={client?.name ?? "Job"}
        subtitle={
          <>
            {labelFor(job.type)} ·{" "}
            {when.toLocaleDateString("en-NG", { weekday: "short", day: "numeric", month: "short" })},{" "}
            {when.toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" })} · <StatusText value={job.status} className="text-[15px]" />
          </>
        }
      />

      <dl className="list mb-4">
        <div className="flex min-h-[52px] items-start justify-between gap-4 px-4 py-3">
          <dt className="text-[15px] text-muted">Address</dt>
          <dd className="text-right text-[15px] font-semibold">{site?.address ?? site?.label ?? "Not given"}</dd>
        </div>
        {site?.access_note && (
          <div className="flex min-h-[52px] items-start justify-between gap-4 px-4 py-3">
            <dt className="text-[15px] text-muted">Access</dt>
            <dd className="text-right text-[15px] font-semibold">{site.access_note}</dd>
          </div>
        )}
      </dl>

      <div className="mb-4">
        <FieldActions jobId={id} status={job.status} />
      </div>

      {items && items.length > 0 && <Checklist jobId={id} items={items} />}

      <h2 className="section-title">Photos</h2>
      <div className="grid grid-cols-2 gap-2">
        <PhotoUpload jobId={id} companyId={member!.companyId} kind="before" />
        <PhotoUpload jobId={id} companyId={member!.companyId} kind="after" />
      </div>
    </div>
  );
}

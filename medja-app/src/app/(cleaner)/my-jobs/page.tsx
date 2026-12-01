import Link from "next/link";
import { getMember } from "@/lib/auth";
import { createServerClient } from "@/lib/supabase/server";
import { EmptyState, PageHeader, SectionTitle, StatusText, labelFor, statusDot } from "@/components/ui";
import { IconChevron } from "@/components/icons";

type Job = {
  id: string;
  type: string;
  status: string;
  scheduled_at: string;
  clients: { name: string } | null;
  client_sites: { label: string } | null;
};

function dayTitle(d: Date, today: Date): string {
  const diff = Math.round((new Date(d).setHours(0, 0, 0, 0) - today.getTime()) / 86400000);
  if (diff === 0) return "Today";
  if (diff === 1) return "Tomorrow";
  if (diff === -1) return "Yesterday";
  return d.toLocaleDateString("en-NG", { weekday: "long", day: "numeric", month: "long" });
}

/** Consecutive day groups; each day reads morning to evening. */
function byDay(jobs: Job[], today: Date) {
  const out: { key: string; title: string; jobs: Job[] }[] = [];
  for (const j of jobs) {
    const d = new Date(j.scheduled_at);
    const key = d.toDateString();
    const last = out[out.length - 1];
    if (last?.key === key) last.jobs.push(j);
    else out.push({ key, title: dayTitle(d, today), jobs: [j] });
  }
  for (const g of out) g.jobs.sort((a, b) => a.scheduled_at.localeCompare(b.scheduled_at));
  return out;
}

export default async function MyJobsPage() {
  const member = await getMember();
  const supabase = await createServerClient();

  // my_jobs is the cleaner's own assigned jobs, without prices (migration 0026).
  const { data: jobs, error } = await supabase
    .from("my_jobs")
    .select("id, type, status, scheduled_at, clients(name), client_sites(label)")
    .order("scheduled_at");
  if (error) throw new Error("Couldn't load your jobs. Check your connection and try again.");

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const all = (jobs ?? []) as unknown as Job[];
  const next = all.filter((j) => new Date(j.scheduled_at) >= today);
  const past = all.filter((j) => new Date(j.scheduled_at) < today).reverse();
  const upcoming = byDay(next, today);
  const earlier = byDay(past, today);
  const todayCount = next.filter((j) => new Date(j.scheduled_at).toDateString() === today.toDateString()).length;

  const renderDay = (g: { key: string; title: string; jobs: Job[] }) => (
    <section key={g.key}>
      <SectionTitle title={g.title} detail={`${g.jobs.length} job${g.jobs.length === 1 ? "" : "s"}`} />
      <ul className="list">
        {g.jobs.map((j) => (
          <li key={j.id}>
            <Link href={`/my-jobs/${j.id}`} className="list-row">
              <span className="w-14 shrink-0">
                <span className="money block text-[15px] font-bold">
                  {new Date(j.scheduled_at).toLocaleTimeString("en-NG", { hour: "2-digit", minute: "2-digit" })}
                </span>
                <span className={`mt-1.5 block h-2 w-2 rounded-full ${statusDot(j.status)}`} aria-hidden="true" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">{j.clients?.name ?? "Client"}</span>
                <span className="block truncate text-[13px] text-muted">
                  {[labelFor(j.type), j.client_sites?.label].filter(Boolean).join(" · ")}
                </span>
              </span>
              <StatusText value={j.status} />
              <IconChevron className="h-4 w-4 shrink-0 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="My jobs"
        subtitle={
          <>
            {member?.name ? `Hi ${member.name}. ` : ""}
            {todayCount === 0
              ? "No jobs today."
              : `${todayCount} job${todayCount === 1 ? "" : "s"} today.`}
          </>
        }
      />

      {all.length === 0 ? (
        <EmptyState title="No jobs assigned" hint="Your supervisor will assign jobs to you. They will show up here." />
      ) : (
        <>
          {upcoming.length ? (
            upcoming.map(renderDay)
          ) : (
            <EmptyState title="Nothing coming up" hint="You have no jobs from today on." />
          )}
          {earlier.length ? (
            <>
              <h2 className="mt-10 text-2xl font-extrabold">Earlier</h2>
              {earlier.map(renderDay)}
            </>
          ) : null}
        </>
      )}
    </div>
  );
}

import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/money";
import { EmptyState, PageHeader, SectionTitle, StatusText, labelFor, statusDot } from "@/components/ui";
import { IconPlus } from "@/components/icons";

const FILTERS = [
  { key: "", label: "All" },
  { key: "booked", label: "Booked" },
  { key: "in_progress", label: "In progress" },
  { key: "done", label: "Done" },
  { key: "paid", label: "Paid" },
];

type Job = {
  id: string; type: string; status: string; scheduled_at: string; value_kobo: number | null;
  clients: { name: string } | null; client_sites: { label: string } | null;
};

const SELECT = "id, type, status, scheduled_at, value_kobo, clients(name), client_sites(label)";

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

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>;
}) {
  const { status } = await searchParams;
  const supabase = await createServerClient();
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  // Upcoming first (soonest at the top), then the most recent past days.
  let nextQ = supabase.from("jobs").select(SELECT).gte("scheduled_at", today.toISOString()).order("scheduled_at", { ascending: true }).limit(60);
  let pastQ = supabase.from("jobs").select(SELECT).lt("scheduled_at", today.toISOString()).order("scheduled_at", { ascending: false }).limit(40);
  if (status) { nextQ = nextQ.eq("status", status); pastQ = pastQ.eq("status", status); }
  const [{ data: next, error: e1 }, { data: past, error: e2 }] = await Promise.all([nextQ, pastQ]);
  if (e1 || e2) throw new Error("Couldn't load jobs. Check your connection and try again.");

  const upcoming = byDay((next ?? []) as unknown as Job[], today);
  const earlier = byDay((past ?? []) as unknown as Job[], today);

  const renderDay = (g: { key: string; title: string; jobs: Job[] }) => (
    <section key={g.key}>
      <SectionTitle
        title={g.title}
        detail={`${g.jobs.length} job${g.jobs.length === 1 ? "" : "s"} · ${formatNaira(g.jobs.reduce((s, j) => s + (j.value_kobo ?? 0), 0))}`}
      />
      <ul className="list">
        {g.jobs.map((j) => (
          <li key={j.id}>
            <Link href={`/jobs/${j.id}`} className="list-row">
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
              <span className="flex flex-col items-end gap-0.5">
                <span className="money text-[15px] font-bold">{formatNaira(j.value_kobo ?? 0)}</span>
                <StatusText value={j.status} />
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Jobs"
        actions={<Link href="/jobs/new" className="btn-primary rounded-full"><IconPlus className="h-4 w-4" />New job</Link>}
      />

      <nav aria-label="Filter jobs by status" className="-mx-1 mb-2 flex gap-2 overflow-x-auto px-1 pb-1">
        {FILTERS.map((f) => {
          const active = (status ?? "") === f.key;
          return (
            <Link
              key={f.key}
              href={f.key ? `/jobs?status=${f.key}` : "/jobs"}
              aria-current={active ? "page" : undefined}
              className={`inline-flex min-h-[40px] shrink-0 items-center rounded-full border px-4 text-sm font-semibold transition-colors ${
                active ? "border-primary bg-primary text-white" : "border-line bg-white text-muted hover:text-ink"
              }`}
            >
              {f.label}
            </Link>
          );
        })}
      </nav>

      {upcoming.length === 0 && earlier.length === 0 ? (
        <div className="mt-4">
          <EmptyState
            title={status ? `No ${labelFor(status).toLowerCase()} jobs` : "No jobs yet"}
            hint={status ? "Try another filter." : "Book your first job: pick a client and a time, then assign a cleaner."}
            action={status ? { href: "/jobs", label: "Show all jobs" } : { href: "/jobs/new", label: "Book a job" }}
          />
        </div>
      ) : (
        <>
          {upcoming.length ? upcoming.map(renderDay) : (
            <div className="mt-4"><EmptyState title="Nothing coming up" hint="No jobs booked from today on." action={{ href: "/jobs/new", label: "Book a job" }} /></div>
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

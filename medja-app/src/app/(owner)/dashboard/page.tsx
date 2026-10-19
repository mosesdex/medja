import Link from "next/link";
import { getMember } from "@/lib/auth";
import { dashboardSummary } from "@/features/dashboard/queries";
import { RevenueChart } from "@/features/dashboard/RevenueChart";
import { GettingStarted } from "@/features/dashboard/GettingStarted";
import { InstallPrompt } from "@/components/InstallPrompt";
import { Naira, StatTile, EmptyState, PageHeader, StatusText, labelFor, statusDot } from "@/components/ui";
import { IconPlus } from "@/components/icons";
import { formatNaira } from "@/lib/money";
import { createServerClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const member = await getMember();
  const s = await dashboardSummary();

  const supabase = await createServerClient();
  const [clientsC, staffC, jobsC, company] = await Promise.all([
    supabase.from("clients").select("id", { count: "exact", head: true }),
    supabase.from("staff_profiles").select("id", { count: "exact", head: true }),
    supabase.from("jobs").select("id", { count: "exact", head: true }),
    supabase.from("companies").select("slug").eq("id", member?.companyId ?? "").maybeSingle(),
  ]);
  const setupSteps = [
    { done: (clientsC.count ?? 0) > 0, label: "Add your first client", href: "/clients/new" },
    { done: (staffC.count ?? 0) > 0, label: "Add a staff member", href: "/staff/new" },
    { done: (jobsC.count ?? 0) > 0, label: "Book a job", href: "/jobs/new" },
    { done: Boolean((company.data as { slug: string | null } | null)?.slug), label: "Set your booking link", href: "/settings" },
  ];
  const today = new Date().toLocaleDateString("en-NG", {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

  return (
    <div className="mx-auto max-w-4xl">
      <PageHeader
        title={member?.name ? `Hi ${member.name}` : "Hi there"}
        subtitle={today}
        actions={<Link href="/jobs/new" className="btn-primary rounded-full"><IconPlus className="h-4 w-4" />New job</Link>}
      />

      <InstallPrompt />
      <GettingStarted steps={setupSteps} />

      <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-3">
        {/* Money leads: Outstanding spans the phone row, then the two daily figures. */}
        <Link href="/money/overdue" className="col-span-2 rounded-2xl transition-opacity hover:opacity-90 md:col-span-1" aria-label={`Outstanding ${formatNaira(s.outstandingKobo)}. Open receivables`}>
          <StatTile label="Outstanding" value={formatNaira(s.outstandingKobo)} tone={s.outstandingKobo > 0 ? "amber" : "default"} />
        </Link>
        <StatTile label="Jobs today" value={String(s.jobsToday.length)} />
        <StatTile label="Collected today" value={formatNaira(s.collectedTodayKobo)} tone="green" />
      </div>

      {s.overdueCount > 0 && (
        <Link
          href="/money/overdue"
          className="card mb-4 flex min-h-[48px] items-center gap-3 border-amber/40 bg-amber-soft p-3 hover:opacity-90"
        >
          <span className="text-sm font-semibold text-amber">
            {s.overdueCount} invoice{s.overdueCount > 1 ? "s" : ""} overdue. Review and send reminders
          </span>
        </Link>
      )}

      {s.newBookings.length > 0 && (
        <section className="mb-4" aria-labelledby="new-bookings-title">
          <h2 id="new-bookings-title" className="section-title mt-0 text-accent">
            <span>{s.newBookings.length} new booking request{s.newBookings.length > 1 ? "s" : ""}</span>
          </h2>
          <ul className="list border-accent/30">
            {s.newBookings.map((b) => (
              <li key={b.id}>
                <Link href={`/jobs/${b.id}`} className="list-row">
                  <span className="min-w-0 flex-1 truncate font-bold">{b.client}</span>
                  <span className="whitespace-nowrap text-[13px] text-muted">{b.when}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="mb-4">
        <RevenueChart data={s.monthlyRevenue} />
      </div>

      <section aria-labelledby="today-jobs-title">
        <div className="mb-2 mt-6 flex items-center justify-between gap-3">
          <h2 id="today-jobs-title" className="text-[17px] font-extrabold">Today&apos;s jobs</h2>
          <Link href="/jobs" className="inline-flex min-h-[44px] items-center text-[15px] font-semibold text-primary hover:underline">All jobs</Link>
        </div>

        {!s.jobsToday.length ? (
          <EmptyState title="No jobs today" hint="Jobs booked for today show here." action={{ href: "/jobs/new", label: "Book a job" }} />
        ) : (
          <ul className="list">
            {s.jobsToday.map((j) => (
              <li key={j.id}>
                <Link href={`/jobs/${j.id}`} className="list-row">
                  <span className="w-14 shrink-0">
                    <span className="money block text-[15px] font-bold">{j.when}</span>
                    <span className={`mt-1.5 block h-2 w-2 rounded-full ${statusDot(j.status)}`} aria-hidden="true" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold">{j.client}</span>
                    <span className="block truncate text-[13px] text-muted">{labelFor(j.type)}</span>
                  </span>
                  <span className="flex flex-col items-end gap-0.5">
                    <span className="whitespace-nowrap text-[15px] font-bold"><Naira kobo={j.valueKobo} /></span>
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

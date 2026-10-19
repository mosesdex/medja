import { createServerClient } from "@/lib/supabase/server";
import { computeAttendance, formatDuration } from "@/features/attendance/compute";
import { EmptyState, PageHeader } from "@/components/ui";

const initials = (name: string) =>
  name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export default async function AttendancePage() {
  const supabase = await createServerClient();

  // This month's GPS check-in/out events.
  const start = new Date();
  start.setDate(1);
  start.setHours(0, 0, 0, 0);

  const { data: events, error: eventsError } = await supabase
    .from("job_events")
    .select("staff_id, type, at")
    .gte("at", start.toISOString());

  const { data: staff, error: staffError } = await supabase
    .from("staff_profiles")
    .select("id, name");
  if (eventsError || staffError) {
    throw new Error("Couldn't load attendance. Check your connection and try again.");
  }

  const attendance = computeAttendance(
    (events ?? []).map((e) => ({
      staffId: e.staff_id as string | null,
      type: e.type as "check_in" | "check_out",
      at: e.at as string,
    })),
  );
  const byStaff = new Map(attendance.map((a) => [a.staffId, a]));

  const monthLabel = start.toLocaleDateString("en-NG", { month: "long", year: "numeric" });

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        back={{ href: "/staff", label: "Staff" }}
        title="Attendance"
        subtitle={`${monthLabel}, from check-ins on jobs`}
      />

      {!staff?.length ? (
        <EmptyState
          title="No staff yet"
          hint="Add staff and their check-ins on jobs will show here."
          action={{ href: "/staff/new", label: "Add staff" }}
        />
      ) : (
        <>
          <ul className="list">
            {staff.map((s) => {
              const a = byStaff.get(s.id as string);
              return (
                <li key={s.id} className="flex min-h-[60px] items-center gap-3 px-4 py-3">
                  <span
                    aria-hidden="true"
                    className="flex h-10 w-10 flex-none items-center justify-center rounded-full bg-primary text-[13px] font-bold text-white"
                  >
                    {initials(s.name as string)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-bold">{s.name}</div>
                    <div className="text-[13px] text-muted">
                      {a ? `${a.sessions} visit${a.sessions === 1 ? "" : "s"}` : "No check-ins yet"}
                      {a && a.openSessions > 0 ? ` · ${a.openSessions} not checked out` : ""}
                    </div>
                  </div>
                  <div className="shrink-0 text-right">
                    <div className="money whitespace-nowrap text-[15px] font-bold">
                      {a ? formatDuration(a.minutes) : "None"}
                    </div>
                    <div className="text-[13px] text-muted">this month</div>
                  </div>
                </li>
              );
            })}
          </ul>
          {staff.some((s) => !byStaff.has(s.id as string)) && (
            <p className="hint">
              Hours come from cleaners checking in and out on their jobs in the app.
            </p>
          )}
        </>
      )}
    </div>
  );
}

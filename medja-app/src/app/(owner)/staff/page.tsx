import Link from "next/link";
import { createServerClient } from "@/lib/supabase/server";
import { EmptyState, PageHeader, StatusText } from "@/components/ui";
import { IconChevron, IconPlus } from "@/components/icons";

const initials = (name: string) =>
  name.split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();

export default async function StaffPage() {
  const supabase = await createServerClient();
  const { data: staff, error } = await supabase
    .from("staff_profiles")
    .select("id, name, role_title, vetting_status")
    .order("created_at", { ascending: false });
  if (error) throw new Error("Couldn't load staff. Check your connection and try again.");

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title="Staff"
        subtitle={staff?.length ? `${staff.length} on your team` : undefined}
        actions={<Link href="/staff/new" className="btn-primary rounded-full"><IconPlus className="h-4 w-4" />Add staff</Link>}
      />

      <nav aria-label="Staff pages" className="mb-4 grid grid-cols-2 gap-3">
        <Link href="/staff/attendance" className="btn-outline">Attendance</Link>
        <Link href="/staff/payroll" className="btn-outline">Payroll</Link>
      </nav>

      {!staff?.length ? (
        <EmptyState
          title="No staff yet"
          hint="Add your cleaners with their ID and guarantor details so you can vet them."
          action={{ href: "/staff/new", label: "Add staff" }}
        />
      ) : (
        <ul className="list">
          {staff.map((s) => (
            <li key={s.id}>
              <Link href={`/staff/${s.id}`} className="list-row">
                <span
                  aria-hidden="true"
                  className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-primary text-sm font-bold text-white"
                >
                  {initials(s.name)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{s.name}</span>
                  <span className="block truncate text-[13px] text-muted">{s.role_title}</span>
                </span>
                <StatusText value={s.vetting_status ?? "pending"} className="whitespace-nowrap" />
                <IconChevron className="h-4 w-4 flex-none text-muted" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <p className="card mt-4 border-accent/30 bg-accent-soft p-4 text-[15px] font-semibold text-accent">
        Once a cleaner is vetted, you can send clients their verified profile before a visit.
      </p>
    </div>
  );
}

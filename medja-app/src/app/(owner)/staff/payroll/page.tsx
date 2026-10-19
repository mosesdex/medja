import { createServerClient } from "@/lib/supabase/server";
import { runPayroll } from "@/features/payroll/actions";
import { Naira, EmptyState, PageHeader } from "@/components/ui";
import { SubmitButton } from "@/components/SubmitButton";

export default async function PayrollPage() {
  const supabase = await createServerClient();
  const { data: runs } = await supabase
    .from("payroll_runs")
    .select("id, period_start, period_end, total_kobo, payroll_items(staff_id, jobs_count, amount_kobo, staff_profiles(name))")
    .order("created_at", { ascending: false })
    .limit(6);

  const thisMonth = new Date().toISOString().slice(0, 7);

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader back={{ href: "/staff", label: "Staff" }} title="Payroll" subtitle="Pay is worked out from each person's completed jobs and rate." />

      <form action={runPayroll} className="card mb-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-end">
        <div className="flex-1">
          <label htmlFor="pay-month" className="label">Month</label>
          <input id="pay-month" name="month" type="month" defaultValue={thisMonth} className="field" required />
        </div>
        <SubmitButton pendingLabel="Running…" confirm="Run payroll for this month? It records what each staff member is owed.">
          Run payroll
        </SubmitButton>
      </form>

      {!runs?.length ? (
        <EmptyState title="No payroll runs yet" hint="Run payroll for a month to compute staff payouts from completed jobs." />
      ) : (
        <div className="flex flex-col gap-3">
          {runs.map((r) => (
            <div key={r.id} className="card p-4">
              <div className="mb-2 flex items-center justify-between">
                <div className="font-bold">
                  {new Date(r.period_start).toLocaleDateString("en-NG", { month: "long", year: "numeric" })}
                </div>
                <span className="text-lg font-extrabold text-accent"><Naira kobo={r.total_kobo} /></span>
              </div>
              <div className="divide-y divide-line text-sm">
                {(r.payroll_items as unknown as { staff_id: string; jobs_count: number; amount_kobo: number; staff_profiles: { name: string } | null }[]).map((it, idx) => (
                  <div key={idx} className="flex justify-between gap-3 py-2 text-[15px]">
                    <span>{it.staff_profiles?.name ?? "Staff"} · {it.jobs_count} job{it.jobs_count === 1 ? "" : "s"}</span>
                    <Naira kobo={it.amount_kobo} />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

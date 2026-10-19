import { getMember } from "@/lib/auth";
import { createServerClient } from "@/lib/supabase/server";
import { formatNaira } from "@/lib/money";
import { PageHeader, StatTile, labelFor } from "@/components/ui";

export default async function MyPayPage() {
  const member = await getMember();
  const supabase = await createServerClient();

  const { data: staff, error: staffError } = await supabase
    .from("staff_profiles")
    .select("id, pay_kobo, pay_basis")
    .eq("user_id", member?.userId ?? "")
    .maybeSingle();
  if (staffError) throw new Error("Couldn't load your pay. Check your connection and try again.");

  // Count this month's completed jobs assigned to this staff member.
  const { count, error: countError } = await supabase
    .from("job_assignments")
    .select("id", { count: "exact", head: true })
    .eq("staff_id", (staff as { id: string } | null)?.id ?? "");
  if (countError) throw new Error("Couldn't load your pay. Check your connection and try again.");

  const rate = (staff as { pay_kobo: number | null } | null)?.pay_kobo ?? 0;
  const basis = (staff as { pay_basis: string } | null)?.pay_basis ?? "per_job";

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader title="My pay" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <StatTile label="Jobs assigned" value={String(count ?? 0)} />
        <StatTile label={`Your rate (${labelFor(basis).toLowerCase()})`} value={formatNaira(rate)} tone="green" />
      </div>
      <p className="mt-4 text-[15px] text-muted">
        Your manager runs payroll and records each payment. Ask them if anything looks wrong.
      </p>
    </div>
  );
}

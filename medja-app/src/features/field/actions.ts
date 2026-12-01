"use server";

import { revalidatePath } from "next/cache";
import { createServerClient } from "@/lib/supabase/server";
import { getMember, getUser } from "@/lib/auth";

async function currentStaffId(companyId: string): Promise<string | null> {
  const user = await getUser();
  if (!user) return null;
  const supabase = await createServerClient();
  const { data } = await supabase
    .from("staff_profiles")
    .select("id")
    .eq("company_id", companyId)
    .eq("user_id", user.id)
    .maybeSingle();
  return (data as { id: string } | null)?.id ?? null;
}

export async function checkEvent(
  jobId: string,
  type: "check_in" | "check_out",
  coords: { lat: number; lng: number } | null,
) {
  const member = await getMember();
  if (!member) throw new Error("No company");
  const supabase = await createServerClient();

  const { error } = await supabase.from("job_events").insert({
    company_id: member.companyId,
    job_id: jobId,
    staff_id: await currentStaffId(member.companyId),
    type,
    lat: coords?.lat ?? null,
    lng: coords?.lng ?? null,
    located: coords != null,
  });
  if (error) throw new Error("Couldn't save that. Check your connection and try again.");

  if (type === "check_in") {
    const { error: e } = await supabase.rpc("cleaner_set_job_status", { p_job: jobId, p_status: "in_progress" });
    if (e) throw new Error("Checked in, but the job status didn't update. Try again.");
  }
  revalidatePath(`/my-jobs/${jobId}`);
  revalidatePath("/my-jobs");
}

export async function completeJob(jobId: string) {
  const supabase = await createServerClient();
  // Cleaners can't write the jobs table directly; this RPC only moves status forward.
  const { error } = await supabase.rpc("cleaner_set_job_status", { p_job: jobId, p_status: "done" });
  if (error) throw new Error("Couldn't finish the job. Check your connection and try again.");
  revalidatePath(`/my-jobs/${jobId}`);
  revalidatePath("/my-jobs");
}

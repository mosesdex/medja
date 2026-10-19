"use server";

import { createServerClient } from "@/lib/supabase/server";

export interface RateResult {
  ok: boolean;
  error?: string;
}

/** Public: submit a 1-5 star rating for a job via the security-definer RPC. */
export async function submitRating(
  jobId: string,
  stars: number,
  comment: string,
): Promise<RateResult> {
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("submit_rating", {
    p_job_id: jobId,
    p_stars: stars,
    p_comment: comment,
  });
  if (error) {
    // Map the RPC's reasons to words a client understands; never show raw DB text.
    const msg = error.message.includes("not finished")
      ? "You can rate this cleaning once it's finished."
      : error.message.includes("already rated")
        ? "Thanks, this cleaning has already been rated."
        : error.message.includes("unknown job")
        ? "We couldn't find this cleaning. Check the link you were sent."
        : "Couldn't send your rating. Check your connection and try again.";
    return { ok: false, error: msg };
  }
  return { ok: true };
}

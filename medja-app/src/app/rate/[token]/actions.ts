"use server";

import { createServerClient } from "@/lib/supabase/server";
import { looksLikeRatingToken } from "@/lib/rating-token";

export interface RateResult {
  ok: boolean;
  error?: string;
}

/** Public: submit a 1-5 star rating via the security-definer RPC, keyed by the link's secret token. */
export async function submitRating(
  token: string,
  stars: number,
  comment: string,
): Promise<RateResult> {
  if (!looksLikeRatingToken(token)) {
    return { ok: false, error: "We couldn't find this cleaning. Check the link you were sent." };
  }
  const supabase = await createServerClient();
  const { error } = await supabase.rpc("submit_rating", {
    p_token: token,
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

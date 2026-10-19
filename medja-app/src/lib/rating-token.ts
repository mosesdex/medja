import { createHash, createHmac } from "node:crypto";

/**
 * Secret rating links (migration 0025). The token is derived, not stored: an
 * HMAC of the job id with a server secret, so the owner's job page can rebuild
 * the same link on every visit while the database keeps only its SHA-256.
 * Without the secret, a job id (which staff can see) doesn't give you the link.
 */
const CONTEXT = "medja-rating-link:v1:";

/** 43-char base64url token for a job. */
export function deriveRatingToken(secret: string, jobId: string): string {
  if (!secret) throw new Error("Rating link secret is not set");
  return createHmac("sha256", secret).update(CONTEXT + jobId).digest("base64url");
}

/** What the database stores and the public RPCs compare against. */
export function ratingTokenHash(token: string): string {
  return createHash("sha256").update(token, "utf8").digest("hex");
}

/** Cheap shape check before touching the database (old job-id links fail it). */
export function looksLikeRatingToken(value: string): boolean {
  return /^[A-Za-z0-9_-]{43}$/.test(value);
}

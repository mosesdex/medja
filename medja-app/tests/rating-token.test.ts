import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { deriveRatingToken, looksLikeRatingToken, ratingTokenHash } from "../src/lib/rating-token";

const JOB = "8edc8d81-23e4-4dc6-b66e-011b027e0878";

describe("rating link tokens", () => {
  it("is stable per job and secret, so the owner page rebuilds the same link", () => {
    expect(deriveRatingToken("s3cret", JOB)).toBe(deriveRatingToken("s3cret", JOB));
  });

  it("differs by job and by secret", () => {
    const t = deriveRatingToken("s3cret", JOB);
    expect(deriveRatingToken("s3cret", "2c40f6e6-641e-4d0b-82fd-7a6f912fb0c1")).not.toBe(t);
    expect(deriveRatingToken("other", JOB)).not.toBe(t);
  });

  it("never contains the job id and is URL-safe", () => {
    const t = deriveRatingToken("s3cret", JOB);
    expect(t).not.toContain(JOB);
    expect(looksLikeRatingToken(t)).toBe(true);
  });

  it("rejects old job-id links and junk by shape", () => {
    expect(looksLikeRatingToken(JOB)).toBe(false);
    expect(looksLikeRatingToken("")).toBe(false);
    expect(looksLikeRatingToken("a".repeat(44))).toBe(false);
  });

  it("refuses to derive without a secret", () => {
    expect(() => deriveRatingToken("", JOB)).toThrow();
  });

  it("hashes like Postgres encode(sha256(convert_to(token,'UTF8')),'hex')", () => {
    const t = deriveRatingToken("s3cret", JOB);
    expect(ratingTokenHash(t)).toBe(createHash("sha256").update(t).digest("hex"));
    expect(ratingTokenHash(t)).toMatch(/^[0-9a-f]{64}$/);
  });
});

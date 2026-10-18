import "server-only";
import { randomInt } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/dexmail";
import { hashCode, signSession, type SessionUser } from "@/lib/session";

const CODE_TTL_MIN = 10;

export class AuthError extends Error {}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const LOCKED = "Too many wrong codes from this network. Try again in an hour.";

export function normalizeEmail(raw: unknown): string {
  const email = String(raw ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) throw new AuthError("Enter a valid email address.");
  return email;
}

/**
 * Creates a 6-digit code for the email and sends it through DexMail.
 * `client` is the caller's network address; rate limits and lockouts are
 * scoped to it and enforced atomically in the database (migration 0021).
 */
export async function requestCode(email: string, client: string): Promise<void> {
  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const codeHash = hashCode(email, code);

  const { data: status, error } = await createServiceClient().rpc("auth_issue_code", {
    p_email: email,
    p_code_hash: codeHash,
    p_client: client,
    p_ttl_minutes: CODE_TTL_MIN,
  });
  if (error) throw new Error(`Could not store sign-in code: ${error.message}`);
  if (status === "locked") throw new AuthError(LOCKED);
  if (status === "rate_limited") {
    throw new AuthError("Too many codes requested. Wait a few minutes and try again.");
  }

  await sendEmail({
    to: email,
    subject: `${code} is your Medja sign-in code`,
    html: codeEmail(code),
    idempotencyKey: `medja-otp-${codeHash.slice(0, 32)}`,
  });
}

/** Checks the code; on success returns the user and a session token. */
export async function verifyCode(
  email: string,
  rawCode: unknown,
  client: string,
): Promise<{ user: SessionUser; token: string }> {
  const code = String(rawCode ?? "").replace(/\D/g, "");
  if (code.length !== 6) throw new AuthError("Enter the 6-digit code from your email.");

  const db = createServiceClient();
  const { data: status, error } = await db.rpc("auth_check_code", {
    p_email: email,
    p_code_hash: hashCode(email, code),
    p_client: client,
  });
  if (error) throw new Error(`Could not check sign-in code: ${error.message}`);

  switch (status) {
    case "ok":
      break;
    case "wrong":
      throw new AuthError("That code is not right. Check the email and try again.");
    case "locked":
      throw new AuthError(LOCKED);
    default:
      throw new AuthError("That code has expired or was already used. Request a new one.");
  }

  const { data: userRow, error: userError } = await db
    .from("app_users")
    .upsert({ email, last_login_at: new Date().toISOString() }, { onConflict: "email" })
    .select("id, email")
    .single();
  if (userError || !userRow) {
    throw new Error(`Could not sign in: ${userError?.message ?? "no user"}`);
  }

  const user = userRow as SessionUser;
  return { user, token: await signSession(user) };
}

function codeEmail(code: string): string {
  return `<!doctype html><html><body style="margin:0;background:#f8fafc;font-family:-apple-system,Segoe UI,Roboto,sans-serif">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:440px;background:#fff;border:1px solid #e2e8f0;border-radius:16px">
<tr><td style="padding:28px">
<div style="font-size:20px;font-weight:700;color:#0f172a">Medja</div>
<p style="color:#475569;font-size:15px;margin:16px 0 8px">Your sign-in code:</p>
<div style="font-size:34px;font-weight:700;letter-spacing:8px;color:#1d4ed8">${code}</div>
<p style="color:#64748b;font-size:13px;margin:16px 0 0">It expires in ${CODE_TTL_MIN} minutes. If you didn't ask for it, ignore this email.</p>
</td></tr></table></td></tr></table></body></html>`;
}

import "server-only";
import { randomInt, timingSafeEqual } from "node:crypto";
import { createServiceClient } from "@/lib/supabase/server";
import { sendEmail } from "@/lib/dexmail";
import { hashCode, signSession, type SessionUser } from "@/lib/session";

const CODE_TTL_MIN = 10;
const MAX_ATTEMPTS = 5;
const MAX_CODES_PER_WINDOW = 5;
const WINDOW_MIN = 15;

export class AuthError extends Error {}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function normalizeEmail(raw: unknown): string {
  const email = String(raw ?? "").trim().toLowerCase();
  if (!EMAIL_RE.test(email)) throw new AuthError("Enter a valid email address.");
  return email;
}

/** Creates a 6-digit code for the email and sends it through DexMail. */
export async function requestCode(email: string): Promise<void> {
  const db = createServiceClient();

  const since = new Date(Date.now() - WINDOW_MIN * 60_000).toISOString();
  const { count } = await db
    .from("auth_codes")
    .select("id", { count: "exact", head: true })
    .eq("email", email)
    .gte("created_at", since);
  if ((count ?? 0) >= MAX_CODES_PER_WINDOW) {
    throw new AuthError("Too many codes requested. Wait a few minutes and try again.");
  }

  const code = String(randomInt(0, 1_000_000)).padStart(6, "0");
  const { data: row, error } = await db
    .from("auth_codes")
    .insert({
      email,
      code_hash: hashCode(email, code),
      expires_at: new Date(Date.now() + CODE_TTL_MIN * 60_000).toISOString(),
    })
    .select("id")
    .single();
  if (error) throw new Error(`Could not store sign-in code: ${error.message}`);

  await sendEmail({
    to: email,
    subject: `${code} is your Medja sign-in code`,
    html: codeEmail(code),
    idempotencyKey: `medja-otp-${(row as { id: string }).id}`,
  });
}

/** Checks the code; on success returns the user and a session token. */
export async function verifyCode(
  email: string,
  rawCode: unknown,
): Promise<{ user: SessionUser; token: string }> {
  const code = String(rawCode ?? "").replace(/\D/g, "");
  if (code.length !== 6) throw new AuthError("Enter the 6-digit code from your email.");

  const db = createServiceClient();
  const { data } = await db
    .from("auth_codes")
    .select("id, code_hash, attempts, expires_at")
    .eq("email", email)
    .is("consumed_at", null)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  const row = data as
    | { id: string; code_hash: string; attempts: number; expires_at: string }
    | null;

  if (!row || new Date(row.expires_at) < new Date()) {
    throw new AuthError("That code has expired or was already used. Request a new one.");
  }
  if (row.attempts >= MAX_ATTEMPTS) {
    throw new AuthError("Too many wrong tries. Request a new code.");
  }

  const expected = Buffer.from(row.code_hash, "hex");
  const given = Buffer.from(hashCode(email, code), "hex");
  if (!timingSafeEqual(expected, given)) {
    await db.from("auth_codes").update({ attempts: row.attempts + 1 }).eq("id", row.id);
    throw new AuthError("That code is not right. Check the email and try again.");
  }

  // Single use: only the request that flips consumed_at wins.
  const { data: consumed } = await db
    .from("auth_codes")
    .update({ consumed_at: new Date().toISOString() })
    .eq("id", row.id)
    .is("consumed_at", null)
    .select("id");
  if (!consumed?.length) throw new AuthError("That code was already used. Request a new one.");

  const { data: userRow, error } = await db
    .from("app_users")
    .upsert({ email, last_login_at: new Date().toISOString() }, { onConflict: "email" })
    .select("id, email")
    .single();
  if (error || !userRow) throw new Error(`Could not sign in: ${error?.message ?? "no user"}`);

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

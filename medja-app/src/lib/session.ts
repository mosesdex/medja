import "server-only";
import { createHmac } from "node:crypto";
import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";

/**
 * Medja-issued sessions. The token is a JWT shaped the way PostgREST expects
 * (sub = app_users.id, role = authenticated), signed with the same secret the
 * database API verifies, so auth.uid() and RLS work with no Supabase Auth.
 */

export const SESSION_COOKIE = "medja_session";
export const SESSION_DAYS = 30;

export interface SessionUser {
  id: string;
  email: string;
}

function secret(): Uint8Array {
  const s = process.env.AUTH_JWT_SECRET;
  if (!s) throw new Error("AUTH_JWT_SECRET is not set");
  return new TextEncoder().encode(s);
}

export async function signSession(user: SessionUser): Promise<string> {
  return new SignJWT({ email: user.email, role: "authenticated" })
    .setProtectedHeader({ alg: "HS256", typ: "JWT" })
    .setSubject(user.id)
    .setAudience("authenticated")
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret());
}

export async function verifySession(token: string): Promise<SessionUser | null> {
  try {
    const { payload } = await jwtVerify(token, secret(), { audience: "authenticated" });
    if (!payload.sub || typeof payload.email !== "string") return null;
    return { id: payload.sub, email: payload.email };
  } catch {
    return null;
  }
}

/** The caller's raw token: the web cookie, or a Bearer header from the phone app. */
export async function currentToken(): Promise<string | null> {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value;
  if (cookie) return cookie;
  const auth = (await headers()).get("authorization");
  return auth?.startsWith("Bearer ") ? auth.slice(7) : null;
}

/** The signed-in user, or null. */
export async function currentUser(): Promise<SessionUser | null> {
  const token = await currentToken();
  return token ? verifySession(token) : null;
}

/** Keyed hash of a sign-in code, so the database never holds the code itself. */
export function hashCode(email: string, code: string): string {
  return createHmac("sha256", process.env.AUTH_JWT_SECRET ?? "")
    .update(`${email}:${code}`)
    .digest("hex");
}

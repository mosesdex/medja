import { NextResponse } from "next/server";
import { AuthError, normalizeEmail, verifyCode } from "@/features/auth/otp";
import { SESSION_COOKIE, SESSION_DAYS, clientAddress, crossSiteError } from "@/lib/session";

/**
 * POST { email, challenge, code } → signs in (challenge comes from request-code).
 * Web: sets the httpOnly session cookie. Phone app: uses `token` from the body.
 */
export async function POST(request: Request) {
  const refused = crossSiteError(request);
  if (refused) return NextResponse.json({ error: refused }, { status: 403 });
  try {
    const body = await request.json().catch(() => ({}));
    const { user, token } = await verifyCode(
      normalizeEmail(body.email),
      body.challenge,
      body.code,
      clientAddress(request),
    );
    const res = NextResponse.json({ ok: true, user, token });
    res.cookies.set(SESSION_COOKIE, token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: SESSION_DAYS * 24 * 60 * 60,
    });
    return res;
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: e.message }, { status: 400 });
    }
    console.error("[auth] verify-code failed", e);
    return NextResponse.json(
      { error: "Couldn't sign you in right now. Try again in a minute." },
      { status: 500 },
    );
  }
}

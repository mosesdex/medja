import { NextResponse } from "next/server";
import { AuthError, normalizeEmail, requestCode } from "@/features/auth/otp";
import { clientAddress, crossSiteError } from "@/lib/session";

/** POST { email } → emails a 6-digit sign-in code; returns { challenge } to send back with it. */
export async function POST(request: Request) {
  const refused = crossSiteError(request);
  if (refused) return NextResponse.json({ error: refused }, { status: 403 });
  try {
    const body = await request.json().catch(() => ({}));
    const challenge = await requestCode(normalizeEmail(body.email), clientAddress(request));
    return NextResponse.json({ ok: true, challenge });
  } catch (e) {
    if (e instanceof AuthError) {
      return NextResponse.json({ error: e.message }, { status: 400 });
    }
    console.error("[auth] request-code failed", e);
    return NextResponse.json(
      { error: "Couldn't send the code right now. Try again in a minute." },
      { status: 500 },
    );
  }
}

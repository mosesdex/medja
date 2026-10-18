import { NextResponse } from "next/server";
import { SESSION_COOKIE, currentToken, verifySession } from "@/lib/session";

/** GET → the signed-in user and token (browser data client reads the token here). */
export async function GET() {
  const token = await currentToken();
  const user = token ? await verifySession(token) : null;
  if (!user) return NextResponse.json({ user: null, token: null }, { status: 401 });
  return NextResponse.json(
    { user, token },
    { headers: { "cache-control": "no-store" } },
  );
}

/** DELETE → signs out (clears the web cookie; the phone app drops its token). */
export async function DELETE() {
  const res = NextResponse.json({ ok: true });
  res.cookies.delete(SESSION_COOKIE);
  return res;
}

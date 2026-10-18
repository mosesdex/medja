import { createClient } from "@supabase/supabase-js";

let tokenRequest: Promise<string | null> | null = null;

/** The session token, fetched once from the server (the cookie itself is httpOnly). */
function sessionToken(): Promise<string | null> {
  tokenRequest ??= fetch("/api/auth/session", { cache: "no-store" })
    .then((r) => (r.ok ? r.json() : { token: null }))
    .then((b: { token: string | null }) => b.token)
    .catch(() => null);
  return tokenRequest;
}

/** Database/storage client for Client Components, authorised as the signed-in user. */
export function createBrowserClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { accessToken: sessionToken },
  );
}

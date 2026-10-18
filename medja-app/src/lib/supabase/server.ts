import { createClient } from "@supabase/supabase-js";
import { currentToken } from "@/lib/session";

// NOTE: the client is intentionally schema-permissive during bootstrapping.
// The intended schema lives in src/types/database.ts and supabase/migrations/.

/**
 * Database client for Server Components, Server Actions and Route Handlers.
 * Sends the caller's Medja session token, so RLS sees auth.uid() = their user id.
 */
export async function createServerClient() {
  const token = await currentToken();
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    { accessToken: async () => token },
  );
}

/** Service-role client for trusted server-only work (sign-in, webhooks, cron). Bypasses RLS. */
export function createServiceClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
}

# Medja on AWS — what the server needs (handoff for Cloud Agent)

Date: 2026-10-18. Owner: Dex. Rule: **everything runs on Dex's own AWS account. No hosted Supabase, no third-party email service.**

## Where things stand

- The hosted Supabase project (`kgrhslfnqpniwexzjuim.supabase.co`) no longer exists (DNS NXDOMAIN). Its data is not available to us.
- Sign-in no longer uses Supabase Auth. Medja now has its own email-code sign-in:
  - `medja-app` (Next.js) serves `POST /api/auth/request-code` (returns a secret `challenge` ticket), `POST /api/auth/verify-code` (needs ticket + code), `GET|DELETE /api/auth/session`.
  - Codes are emailed through **DexMail** `POST /api/send` (Bearer `dxk_…` API key) → DEXMTA.
  - The server signs its own JWTs (`sub` = user id, `role` = `authenticated`) with `AUTH_JWT_SECRET`. The database API verifies the same secret, so all existing row-level security keeps working.
- Data still goes through the open-source Supabase pieces (Postgres + PostgREST + Storage), which must run **self-hosted on AWS**. Supabase Auth (GoTrue) is not used and can be left out.
- Tested locally end to end (web and iPhone simulator): code request, wrong code, right code, single use, sign out, and RLS on the new token.

## What to stand up on AWS

1. **Database + API (self-hosted Supabase, open source)**: Postgres, PostgREST, Storage API (+ Kong gateway). Docker compose from github.com/supabase/supabase `docker/` is fine. GoTrue, Realtime, Studio and Edge Functions are optional.
   - Apply every file in `medja-app/supabase/migrations/` in order (0001 → 0022).
   - Storage buckets used by the apps: `job-photos`, `staff-docs` (policies are in `0018_storage_policies.sql`).
   - The stack's JWT secret = Medja's `AUTH_JWT_SECRET` (same value, kept secret).
2. **Medja web server**: run `medja-app` (`npm ci && npm run build && npm start`, Node 22) behind HTTPS.
3. **DexMail + DEXMTA**: deploy from `~/Enterprise Mail System (PMTA)` (needs outbound port 25, clean IP + reverse DNS, SPF/DKIM/DMARC for the sending domain). In DexMail create an API key with the **sender** role for Medja.
4. **Per-IP rate limit** at the reverse proxy (nginx/Caddy/ALB+WAF) on `POST /api/auth/request-code` and `/api/auth/verify-code`, e.g. 10 requests/minute per IP. The app already limits per email and per network, and each code is bound to the device that requested it (atomic, migrations 0020–0022).
   - **Required:** the proxy must **append** the real client IP to `X-Forwarded-For` (nginx `proxy_add_x_forwarded_for`, Caddy/ALB do this by default) and the Medja server must not be reachable except through it. The app trusts only the last entry, and scopes sign-in lockouts to it.
5. **HTTPS hostnames** (suggested): `app.<domain>` (Medja web + sign-in API), `db.<domain>` (database API), `mail.<domain>` (DexMail).

## Environment values

`medja-app` (server):

| Name | Value |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | `https://db.<domain>` |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | anon key of the self-hosted stack |
| `SUPABASE_SERVICE_ROLE_KEY` | service-role key of the stack (server only) |
| `AUTH_JWT_SECRET` | the stack's JWT secret (server only). Also derives clients' rating links (migration 0025): rotating it makes rating links already sent stop working. |
| `NEXT_PUBLIC_APP_URL` | `https://app.<domain>` |
| `DEXMAIL_URL` | `https://mail.<domain>` |
| `DEXMAIL_API_KEY` | DexMail `dxk_…` key, sender role (server only) |
| `DEXMAIL_FROM_EMAIL` / `DEXMAIL_FROM_NAME` | e.g. `no-reply@<domain>` / `Medja` |
| `PAYSTACK_SECRET_KEY` / `NEXT_PUBLIC_PAYSTACK_PUBLIC_KEY` | as before |

`medja-native` (`.env` / EAS env): `EXPO_PUBLIC_SUPABASE_URL=https://db.<domain>`, `EXPO_PUBLIC_SUPABASE_ANON_KEY=<anon key>`, `EXPO_PUBLIC_API_URL=https://app.<domain>`.

Without `DEXMAIL_URL`/`DEXMAIL_API_KEY` the server refuses to send codes in production (in development it prints them to the log).

## Done when

Dex opens the iPhone app, enters their email, receives a real code in their inbox from DexMail, and lands on the dashboard.

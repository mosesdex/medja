# Medja — application

The real Medja app: a multi-tenant, Android-first PWA for Nigerian cleaning
companies. Next.js (App Router, TypeScript) + Supabase + Paystack.

Built across four phases — see [`docs/superpowers/plans/2026-07-12-medja-implementation.md`](../docs/superpowers/plans/2026-07-12-medja-implementation.md).

## What's implemented

| Phase | Area | Highlights |
|---|---|---|
| 0 | Foundation | Multi-tenant RLS schema, Supabase clients, kobo money helpers |
| 1 | Operate | Email-code sign-in, company onboarding, clients CRM, jobs + calendar, digital job cards with checklists, quotes, naira/VAT invoices, WhatsApp share, owner dashboard |
| 2 | Field | Staff vetting (NIN/guarantor), dispatch, cleaner app, GPS check-in, photo capture (client-compressed), verified-cleaner share |
| 3 | Money | Paystack links (card/transfer/USSD), signed webhook, cash logging, recurring contracts (job + invoice crons), reminders, expenses |
| 4 | Scale | Payroll runs, reports, public booking link, ratings, plan/billing, WhatsApp Business API, offline service worker |

## Local setup

Runs a complete local Supabase stack (Postgres + API + Storage) on your machine,
with demo data and test accounts. **Requires Docker** (Docker Desktop, or
`brew install colima docker && colima start`) and Node 20+.

```bash
cd medja-app
npm install
npm run dev:local     # starts local Supabase, applies migrations + seed, writes .env.local, runs the app
```

Then open http://localhost:3000 and sign in with a test account, e.g.
`owner@medja.test`. Sign-in is a 6-digit email code; locally no email is sent:
the code is printed in the terminal running the app, on a line starting
`[dexmail:dev]`. Every test account (owner, supervisor, accountant, two cleaners,
a new sign-up with no company, and a second company) is listed at the end of
[`supabase/seed.sql`](supabase/seed.sql).

Local ports (set in `supabase/config.toml`): API **55421**, database **55422**,
Studio **http://127.0.0.1:55423**. Stop the stack with `npx -y supabase@2 stop`.
To wipe and reload the demo data: `npx -y supabase@2 db reset`.

If you prefer to manage `.env.local` yourself: `cp .env.local.example .env.local`
(its values already work with the local stack), start the stack with
`npx -y supabase@2 start`, then `npm run dev`.

### Environment (`.env.local`)

See [`.env.local.example`](.env.local.example) for every setting and what it is
for. Locally none of them are secret. In production `AUTH_JWT_SECRET`,
`SUPABASE_SERVICE_ROLE_KEY`, `DEXMAIL_API_KEY` and the Paystack secret must be
real, private values, and `AUTH_JWT_SECRET` must equal the database API's JWT
secret.

## Sign-in (our own, not Supabase Auth)

Email + 6-digit code, generated and checked on our server
([`src/features/auth/otp.ts`](src/features/auth/otp.ts), migrations 0019–0022)
and sent through DexMail (`src/lib/dexmail.ts`). After the code is verified the
server signs a JWT (`sub` = `app_users.id`, `role` = `authenticated`) with
`AUTH_JWT_SECRET`, so Postgres row-level security and `auth.uid()` keep working.
The phone app uses the same API routes (`/api/auth/request-code`,
`/api/auth/verify-code`).

## Database

Migrations live in [`supabase/migrations/`](supabase/migrations), each with
row-level security; they run in order on `supabase start` / `db reset`. Notable
recent ones: 0019–0022 own email-code sign-in, 0023 job events stamped with the
signed-in staff member, 0024–0025 one rating per finished job via a secret
per-job link, 0026 cleaners only read their own assigned jobs (no prices or
money). The plan for running the same stack on our own AWS server is in
[`docs/medja-aws-handoff.md`](../docs/medja-aws-handoff.md). Storage buckets
`job-photos` and `staff-docs` are created by migration `0009`.

## Payments & cron

- Point a Paystack webhook at `POST /api/paystack/webhook` (signature-verified).
- Schedule (e.g. Vercel Cron) `GET /api/cron/generate-jobs` and
  `GET /api/cron/invoice-contracts` daily, sending `Authorization: Bearer $CRON_SECRET`.

## Testing & build

```bash
npm test          # unit tests (money, invoice balances, scheduling, vetting, geo, paystack, recurrence, payroll, plans, rating links)
npm run build     # production build (type-checked)
npx tsc --noEmit  # type check only
```

## Notes

- All money is integer **kobo**; `src/lib/money.ts` is the single source.
- The Supabase client is schema-permissive until `npm run gen:types` runs against
  your linked project (the intended schema is in `src/types/database.ts` and the
  migrations).
- Deploy target: our own AWS server (no third-party hosting); see `docs/medja-aws-handoff.md`. The marketing site + prototypes live in the repo root.
- Design system and UI rules: [`docs/design/medja-design-system.md`](../docs/design/medja-design-system.md). Every screen uses the shared components in `src/components/ui.tsx`.

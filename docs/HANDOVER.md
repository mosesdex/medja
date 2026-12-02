# Medja — developer hand-over

Read this first. It covers what Medja is, how the code is laid out, how to run
it on your machine in about 15 minutes, the rules the project follows, and
what to build next.

## What Medja is

A SaaS for Nigerian cleaning companies (homes, offices, post-construction).
The owner books jobs, assigns cleaners, quotes and invoices in naira, gets paid
(Paystack, transfer, cash), runs payroll and sees reports. Cleaners get their
own simple app: today's jobs, GPS check-in, checklist, photos, check-out.
Clients get a public booking link and a rating link.

Two apps share one backend:

| Folder | What | Stack |
|---|---|---|
| `medja-app/` | Web admin for owners/staff + the server (sign-in API, cron, Paystack webhook) + database migrations | Next.js 15 (App Router, TypeScript), Tailwind |
| `medja-native/` | Phone app (iOS/Android) for owners and cleaners | Expo SDK 57, expo-router, React Native |
| `medja-app/supabase/` | Database: migrations, demo seed, local config | Self-hosted Supabase (Postgres + PostgREST + Storage) with row-level security |
| `docs/` | Plans, design system, audits, AWS migration plan | |
| `prototype/`, `boutika/` | Early HTML mock-ups and a separate product idea; not part of the app | |

## Run it locally

You need Node 20+, Docker (Docker Desktop, or `brew install colima docker && colima start`)
and, for the phone app, Xcode with an iOS simulator.

```bash
git clone https://github.com/mosesdex/medja.git
cd medja
git checkout own-email-otp-auth     # all current work is on this branch

# 1. Web app + local database (+ demo data and test accounts)
cd medja-app
npm install
npm run dev:local                    # http://localhost:3000

# 2. Phone app (new terminal)
cd ../medja-native
npm install
cp .env.example .env
npx expo start --port 8084 --clear   # press i for the iOS simulator
```

No secrets are needed locally. Sign-in is a 6-digit email code; locally no
email is sent, the code is printed in the terminal running the web app on a
line starting `[dexmail:dev]`.

### Test accounts (local only)

| Email | Who | Use it to test |
|---|---|---|
| `owner@medja.test` | Ada Okonkwo, owner of Sparkle Lagos Cleaning | Everything |
| `supervisor@medja.test` | Tunde Bakare, supervisor | Jobs, staff, clients, money; no Settings |
| `accountant@medja.test` | Ngozi Eze, accountant | Owner screens, for the books |
| `cleaner@medja.test` | Chidinma Okafor, cleaner | Cleaner app: own jobs only, no prices |
| `cleaner2@medja.test` | Blessing Adeyemi, cleaner | Each cleaner sees only their own jobs |
| `newowner@medja.test` | New sign-up, no company | Onboarding |
| `rival@medja.test` | Emeka Obi, Rival Cleaners | Companies never see each other's data |

They're created by the end of `medja-app/supabase/seed.sql`. Reset everything
with `npx -y supabase@2 db reset` (in `medja-app`). The demo data's dates are
relative to the day the seed runs.

### Checks before you commit

```bash
cd medja-app && npx tsc --noEmit && npm test     # type check + unit tests
cd medja-native && npx tsc --noEmit
```

## How the important parts work

- **Sign-in is our own, not Supabase Auth.** `/api/auth/request-code` creates a
  hashed 6-digit code and sends it with DexMail (our own mail server);
  `/api/auth/verify-code` checks it (with lockouts per email + client) and
  returns a JWT signed with `AUTH_JWT_SECRET` (`sub` = `app_users.id`). The
  database API trusts the same secret, so row-level security and `auth.uid()`
  work. Code: `medja-app/src/lib/session.ts`, `src/features/auth/otp.ts`,
  migrations 0019–0022.
- **Permissions live in the database (RLS).** Owners/supervisors/accountants see
  their company. Cleaners read only their own assigned jobs through the
  `my_jobs` view (no prices) and change status through
  `cleaner_set_job_status` (migration 0026). Never rely on hiding things in the
  UI alone.
- **Money is integer kobo** everywhere (₦1 = 100 kobo). Helpers in
  `src/lib/money.ts`. An invoice's balance = total − deposit − confirmed
  payments (`src/features/invoices/balance.ts`; the phone app has an identical
  copy that a test keeps in sync).
- **Ratings** use a secret per-job link (`/rate/<token>`, migration 0025),
  one rating per finished job.
- **UI** follows `docs/design/medja-design-system.md`. Use the shared pieces:
  web `src/components/ui.tsx` (PageHeader, EmptyState, StatusText…),
  `SubmitButton`, `LineItemsEditor`; native `src/components/kit.tsx` and
  `ui.tsx`. Plain English copy, no developer notes in the UI, confirm before
  anything hard to undo.

## Rules for this project

1. **No third-party infrastructure.** Everything runs on our own server (AWS),
   open-source pieces self-hosted. No Vercel, hosted Supabase, Google Fonts,
   SaaS email, etc. (The Inter font is bundled in the repo for this reason.)
2. **Never commit secrets.** `.env.local`, `.env` and `medja-native/secrets/`
   are git-ignored. The `.env*.example` files hold only local defaults.
3. **Don't break existing features, business logic or permissions.** Add a
   migration for any database change (next number: 0027); never edit an old one.
4. Small commits with clear messages; work on a branch and open a pull request.

## Where things stand

Done and tested: the full owner web admin and phone app (jobs, clients, staff
and vetting, quotes, invoices, receivables, contracts, expenses, payroll,
reports, booking link, ratings), the cleaner flow on both, own email-code
sign-in, the design-system redesign of both apps, accessibility pass on the web
(axe, WCAG 2.1 AA), and the cleaner data lock-down.

## What's next (in order)

1. **Own AWS server.** Plan: `docs/medja-aws-handoff.md`. Self-hosted Supabase,
   the web app, and DexMail on our domain. Blocked on Dex choosing the domain
   and registrar.
2. **TestFlight / Play Store.** Waiting on (1): the phone app needs a reachable
   server. Steps: set the production URLs in `medja-native/eas.json`, then
   `eas build -p ios --profile production` and `eas submit`. Ask Dex for the
   App Store Connect key; it is not in the repo.
3. **Paystack live setup** once the server exists (webhook at
   `/api/paystack/webhook`, cron routes under `/api/cron/`).
4. **Untested areas:** Android, dark mode, very large text sizes.
5. Online plan changes in Settings are not built yet (the page says so).

## Ask Dex for

Production secrets (only when deploying), App Store / Play Console access,
DexMail access, and the domain decision.

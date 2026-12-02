# Medja — native app (React Native / Expo)

Native iOS + Android app for Medja, sharing the same backend as the web app
(`../medja-app`): self-hosted Supabase (Postgres + API) plus the web app's
sign-in API. Built with Expo SDK 57 + expo-router + supabase-js.

## What's here

- **Sign-in:** email + 6-digit code through the web app's own API
  (`EXPO_PUBLIC_API_URL` → `/api/auth/request-code`, `/api/auth/verify-code`);
  the returned token is kept in AsyncStorage and sent to the database API.
  Not Supabase Auth.
- **Owner/supervisor:** tabs Home · Jobs · Money · More (staff, clients, quotes,
  receivables, reports); forms open as sheets (new job/client/staff/invoice/quote).
- **Cleaner:** My jobs · My pay · Profile; check in (GPS), checklist, photos,
  finish and check out. Cleaners read only their own jobs, without prices
  (`my_jobs` view, migration 0026).
- **Shared logic** under `src/lib` and `src/features` mirrors the web app
  (money, invoice balance, aging, payroll, schedule, …). `balance.ts` must stay
  identical to the web copy (a web test enforces it).
- **UI kit:** `src/components/kit.tsx`, `ui.tsx`, `feedback.tsx`; tokens in
  `src/lib/theme.ts`. Follows `docs/design/medja-design-system.md`.

## Run locally

Start the web app and local database first (see `../medja-app/README.md`), then:

```bash
cd medja-native
npm install
cp .env.example .env      # values already point at the local stack + web app
npx expo start --port 8084 --clear   # press i for the iOS simulator
```

Runs in **Expo Go** (SDK 57). On a fresh simulator Expo downloads Expo Go; if
that stalls, install the cached copy:
`xcrun simctl install booted ~/.expo/ios-simulator-app-cache/Expo-Go-57.*.tar.app`
then open `exp://127.0.0.1:8084`. Sign in with a test account such as
`owner@medja.test` or `cleaner@medja.test`; the code prints in the web app's
terminal (`[dexmail:dev]`).

A real phone can't reach `localhost`: for testers, point the two URLs in `.env`
at a reachable server (the planned AWS server). TestFlight is on hold until that
server exists.

## Build & ship (EAS — the "push to TestFlight via API" path)

One-time:
```bash
npm i -g eas-cli
eas login                 # your Expo account
eas init                  # links this app to an EAS project id
```

Builds (run in Expo's cloud — no local Xcode/Android SDK required):
```bash
eas build --platform ios --profile production
eas build --platform android --profile production
```

Submit to stores **via API** (fills `submit.production` in `eas.json`):
- **iOS / TestFlight:** create an App Store Connect API key (`.p8`), put it in
  `secrets/asc-api-key.p8`, set `ascApiKeyId` + `ascApiKeyIssuerId` in `eas.json`.
  ```bash
  eas submit --platform ios --profile production --latest
  ```
  Uploads to App Store Connect; the build appears in TestFlight automatically.
- **Android / Play internal:** put a Play service-account JSON in
  `secrets/play-service-account.json`.
  ```bash
  eas submit --platform android --profile production --latest
  ```

`secrets/` is gitignored — never commit keys.

## Still to do

- AWS server for the backend (blocked on the domain), then TestFlight / Play.
- Android and dark mode are untested; larger text sizes only partly checked.

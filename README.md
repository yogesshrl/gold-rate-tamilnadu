# Gold Rate Today: Tamil Nadu

An Android app that shows daily gold (22K, 24K) and silver reference rates for Tamil Nadu, in Tamil and English. It is free, needs no account and is funded by ads.

Package name: `com.goldratetoday.tamilnadu`

## Features

- **Rates:** today's 22K, 24K and silver price, with the change from the previous day. If today's rate is not out yet, the app says so.
- **Calculator:** estimates a jewellery bill.
- **History:** 7, 30 and 90 day charts. Touch and slide on the bars to see each day's price.
- **Daily notification:** one push a day with the new 22K rate.
- **Streak:** counts the days in a row the app is opened. The streak is stored on the phone.

## How the rates work

1. The Supabase Edge Function `gold-rates` runs on a schedule (`pg_cron`) and reads public jeweller rate pages.
2. A gold rate is saved only when at least two pages agree within 0.25%. A jump of more than 10% in one day is rejected.
3. The full history is saved as a public JSON file in Supabase Storage.
4. The first save of the day sends the push notification.

The GitHub Actions workflow `update-rates.yml` keeps a backup copy in `data/rates.json`. The app downloads both copies and uses the newer one. If both fail, it shows the last copy saved on the phone, then the copy bundled in the build.

## Tech

Expo SDK 58, React Native, TypeScript, Supabase, Google AdMob, Firebase Analytics, Expo push notifications.

## Project layout

| Path | What it holds |
| --- | --- |
| `App.tsx` | App shell: header, tabs, ads, streak |
| `src/screens/` | Rates, Calculator and History screens |
| `src/lib/` | Calculation, history, streak and consensus logic, with tests |
| `src/i18n.ts` | All Tamil and English text |
| `src/push.ts`, `src/analytics.ts`, `src/ads.ts` | Notifications, usage statistics, ad unit IDs |
| `scripts/` | Backup rate updater and sound generator |
| `supabase/` | Edge Functions and push table SQL |
| `plugins/` | Expo config plugins for the Android build |
| `design/` | Scripts that draw the icon, store graphics and notification cards |
| `docs/` | Privacy policy and notification images, served by GitHub Pages |

## Getting started

You need Node.js 24 and Android Studio with an emulator.

1. Download `google-services.json` from the Firebase console and put it in the project root. It is not stored in git.
2. Install and run:

```bash
npm install
npm run android
```

The app uses native modules, so it does not run in Expo Go. Development builds always show Google's test ads.

## Checks

```bash
npm test
npm run typecheck
npx expo-doctor
```

## Release

```bash
npx eas-cli@latest build -p android --profile production
```

EAS raises the version code automatically and produces an AAB to upload to Play Console.

On Windows, a local release build can fail with "Filename longer than 260 characters". Build from a copy of the project in a short path, or use EAS.

## Supabase

- `supabase/push.sql` creates the push token and push log tables.
- The functions in `supabase/functions/` are self-contained, so they can be pasted into the Supabase dashboard editor.
- `gold-push-register` must have JWT verification turned off, because the app calls it without signing in.

The rate reading rules exist in two places: `scripts/sources.ts` with `src/lib/consensus.ts`, and `supabase/functions/gold-rates/index.ts`. Change both together.

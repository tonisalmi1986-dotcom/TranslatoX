# TranslatoX

TranslatoX is an early-stage language companion for English, Norwegian, and Finnish. Its web and native Android apps include phrase translation, foreground conversation transcription, supported-language translation, system-voice playback, and a device-local phrase list.

The project is actively expanding. Customer support, community moderation, developers, art and design, language contributors, and curious learners are welcome to ask about the early-stage roles through the website. The responsive site also includes language discussion boards, account sign-in, project statistics, version notes, and color themes; the account and community services require the optional Supabase setup below.

## Project layout

- `apps/web` — Next.js website, translation UI, account/community surfaces, and server-side API routes.
- `apps/android` — Expo / React Native Android app.
- `packages/shared` — language options and transcript types.
- `supabase/migrations` — optional accounts, moderated discussions, private media storage, report notices, and aggregate statistics with row-level security.

## Requirements

- Node.js 20.19+ and npm 10+
- An OpenAI API key for AI translation
- A Resend API key and a verified sender address for inquiry delivery
- Android Studio and an Android SDK for local Android builds; an Expo account for EAS builds

## Run locally

1. Copy `.env.example` to `apps/web/.env.local` and add the server credentials. Keep this file private; only the Supabase URL and anonymous key are public client settings.
2. Install the locked dependencies from the repository root with `npm ci`.
3. Start the website and API using `npm run dev:web`.
4. Set `EXPO_PUBLIC_TRANSLATOX_API_URL` in `apps/android/.env` to the reachable URL for the web API (for a physical device, use your computer's LAN address rather than `localhost`).
5. Install the native development build on an emulator or device with `npm run android --workspace @translatox/android`, then start its Metro server with `npm run dev:android`.

The browser and Android clients send supported translation requests to the web API; provider credentials are only read by the server. Listening is user-started, stops when leaving the foreground, and does not store raw audio or session transcripts. Unknown/unsupported speech remains original text and is never sent for translation. Missing configuration is reported as an error instead of returning a fabricated translation or inquiry confirmation.

Live conversation uses the browser or Android system audio route. The web API may list device names when the browser exposes them, but the speech APIs do not let TranslatoX select a microphone or route speech playback; audio routing and volume remain under OS control.

With Supabase configured, accounts use email sign-in links and community posts are private until an authorized admin approves them. Uploaded discussion media is private until approval. Optional voice messages require clear consent, are limited to 60 seconds/5 MB, and expire within 30 days. An operator must configure and verify the scheduled purge before enabling voice sharing. Automated content screening is unavailable; admins manually review every submission. Statistics count registered profiles and approved posts only. Visitor and conversation analytics, donor totals, and user rankings are not collected.

Live user maps/location sharing, direct messaging and file sharing, avatar uploads, invitations and points/missions, paid tiers/payment processing, push notifications, trained voice models, and voice-sample collection are not part of this release.

## Checks and builds

- `npm test` — focused API and shared-language tests.
- `npm run build:web` — production web build.
- `npm run android:build:preview` — EAS preview build for Android.

See [CONTRIBUTING.md](CONTRIBUTING.md) for the contributor workflow,
[SECURITY.md](SECURITY.md) for private vulnerability reporting,
[CHANGELOG.md](CHANGELOG.md) for unreleased application changes,
[docs/SETUP.md](docs/SETUP.md) for deployment, configuration, and privacy
details, and [docs/PLAY-STORE.md](docs/PLAY-STORE.md) for draft Google Play
listing and release preparation. The listing and build notes are preparation
only; no app publication or store release is included.

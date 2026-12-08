# Setup, deployment, and privacy

## Local development

Use Node.js 20.19 or newer and npm 10 or newer. From the repository root, install the locked workspaces with `npm ci`.

1. Copy `.env.example` to `apps/web/.env.local`.
2. Set `OPENAI_API_KEY` on the web server. `OPENAI_MODEL` is optional and defaults to `gpt-4o-mini`.
3. Configure `RESEND_API_KEY`, `INQUIRY_FROM_EMAIL`, and `INQUIRY_TO_EMAIL` to deliver the inquiry form. The sender must be verified with Resend; the intended recipient is `toni.salmi1986@gmail.com`.
4. To enable accounts, discussions, private media uploads, report notices, and live project counts, create a Supabase project and set `NEXT_PUBLIC_SUPABASE_URL` plus `NEXT_PUBLIC_SUPABASE_ANON_KEY`. These two values are public client settings; enable row-level security and never use a service-role key in the browser.
5. Apply every SQL file in `supabase/migrations/` in filename order. Use `supabase db push` after linking the project, or run both migration files in order in the SQL editor. They create the profile, language-board, report, private storage, retention, notification, and aggregate-statistics schema and policies, add the reporter inbox to the `supabase_realtime` publication, and remove the unused automatic-moderation preference. The second migration stops with an actionable error if Supabase Realtime is not enabled.
6. Enable Supabase email OTP/magic-link sign-in and add the deployed `/account` URL (and local `http://localhost:3000/account`) to the project’s allowed redirect URLs.
7. Assign the first admin after that person has completed sign-in. In the Supabase SQL editor, look up their UUID in `auth.users` and run `insert into public.user_roles (user_id, role) values ('<AUTH_USER_UUID>', 'admin');`. Do not expose this role assignment in the client.
8. For optional voice posts, install and authenticate the Supabase CLI, run `supabase link --project-ref <PROJECT_REF>`, then deploy with `supabase functions deploy purge-expired-voice-messages`. Add `supabase_url` and `supabase_service_role_key` secrets to Supabase Vault; never put the service-role key in the web client or source control. Run `supabase/schedule-voice-retention.sql`, verify that the `purge-expired-voice-messages` cron job succeeds, and only then set `community_settings.voice_sharing_enabled = true`. The flag is off by default. Check `net._http_response` and the Edge Function logs for failures. The function removes expired private audio objects and metadata, processing up to 1,000 expired records per run; remaining records are retried on the next scheduled run.
9. Run `npm run dev:web` and open `http://localhost:3000`.
10. Copy `apps/android/.env.example` to `apps/android/.env`. Point `EXPO_PUBLIC_TRANSLATOX_API_URL` at the web server. Use your computer’s LAN IP when testing on a physical Android device.
11. Install the native development build with `npm run android --workspace @translatox/android`, then run `npm run dev:android`. Live conversation recognition requires this native Expo build; microphone permission is requested only when the user starts listening.

## Local Supabase development

The checked-in `supabase/config.toml` configures a local Supabase stack, including the Auth redirect URLs and Realtime required by the community migrations. Install the Supabase CLI and Docker using their official instructions, then run these commands from the repository root:

1. `supabase start` starts the local services.
2. `supabase migration up` applies pending files from `supabase/migrations/` to the local database without resetting its data.
3. `supabase status -o env` prints local connection settings. Copy `API_URL` and `ANON_KEY` into `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` in `apps/web/.env.local`, then restart the web server.
4. Open `http://127.0.0.1:54324` to retrieve local email sign-in links from Inbucket.

Never copy `SERVICE_ROLE_KEY` from the local status output into the browser app. For a linked hosted project, review the target and migrations before running `supabase db push`; this command is intentionally not part of local CI. Live credentials and project linking must be supplied by the operator.

The clients never receive the OpenAI or Resend credentials. If a provider key or email configuration is missing, its API returns a configuration error and the interface does not show success.

The Supabase migration keeps discussion images in a private bucket with a 5 MB cap and JPG/PNG/WebP MIME restrictions. New posts are always inserted as pending, enforced by row-level security. Admins can approve or reject them. Automated screening is unavailable: the admin panel reports this clearly, and every new post remains pending until manual review.

Admins can open `/admin` (also linked from the discussion moderation panel) to review exact persisted submission counts by approval state and language, image/voice attachment totals, and submissions from the last seven days. The inventory lists every matching post newest-first with status and attachment markers; filters and pagination do not hide records from the underlying counts. It excludes device-local phrase lists and listening transcripts. Both the role check and every post/profile query are protected by Supabase row-level security; non-admins receive no inventory data.

## Live conversation behavior

- Listening starts only after the user presses Start and stops when the user presses Stop, leaves the screen, or the app moves to the background.
- Browser/Android speech-recognition services handle microphone input. TranslatoX does not save raw audio. Recognized phrases and translations are kept only in the active screen session.
- The user enters speaker labels; the app does not recognize identities from voices. The user selects a supported language or `Other — don’t translate`; unsupported turns remain original text and are not sent to the translation provider.
- Spoken translations use installed system voices and the device’s current audio route. Web device names are shown only when the browser reports them. The current speech APIs do not expose route selection or the active Android input/output device; Bluetooth, wired/AUX, and built-in routing remain OS-controlled. App volume boost is not provided. Trained voices, donations, voice training, and sample collection are not configured.
- The transcript remains in the current screen session and is shared only after the user presses Share. Transcript sharing uses the system share sheet or a clipboard fallback.
- Community voice recording is optional and available only after the operator enables it following a verified retention setup. The contributor must confirm consent for everyone recorded, start and stop recording on the page, and can delete their own clip. Clips are limited to 60 seconds and 5 MB, private until post approval, and expire before the 30-day ceiling. The scheduled job removes stored files and metadata; monitor failed runs before allowing uploads.

## Deployment

Deploy `apps/web` as a Node.js-compatible Next.js application and set the server environment variables in the hosting dashboard, not in source control or public build arguments. Add the public Supabase URL and anonymous key as build/runtime variables when enabling community services, and configure the Supabase authentication redirect allowlist. Configure `EXPO_PUBLIC_TRANSLATOX_API_URL` with the HTTPS URL for that deployment before building Android. The public inquiry endpoint should be protected with hosting-level rate limiting and abuse controls before a broad launch. Do not log request bodies or translation text.

For Android, install the EAS CLI, sign in, and run `eas init` from `apps/android` to connect a project. A preview APK can be built with `npm run android:build:preview`. The `production` EAS profile creates an Android App Bundle; build it for review, then complete the Google Play Console checks manually. EAS credentials and Play Console access are not included in this repository.

## Privacy notes

- Translation text and the selected languages are sent to the TranslatoX API server and the configured AI provider to produce the result. Do not enter sensitive personal information.
- Translation phrases are not stored in a server-side account or database. The phrase list is stored locally in browser storage or Android app storage and can be cleared by the user.
- Speech recognition is handled by the browser or Android speech-recognition service. Spoken playback uses the browser or device’s built-in text-to-speech service.
- Live conversation is foreground-only. Session transcripts, speaker labels, and system voice choices are not synced to a server. Do not use the feature without the people being recorded knowing and agreeing.
- The inquiry form sends the submitted name, email, topic, and message through Resend to `toni.salmi1986@gmail.com` so the project can reply.
- If Supabase is configured, the project stores the account email with Supabase Auth, a public display name, community post text and moderation status, reports submitted by members, and media explicitly uploaded to a discussion. Posts and their media are not public until approval. Voice posts require consent and are scheduled for deletion within 30 days. Optional report review notices are in-app only, delivered through Supabase Realtime, and visible only to the reporter. Approved content is public; do not share personal or sensitive information. Users can request account/content removal through the project contact email.
- Project statistics use persisted profile and approved discussion-post counts. The app does not collect visitor, location, donor, or conversation analytics, and does not publish top-user rankings.
- The MVP includes no advertising SDK or visitor analytics. Hosting and service providers may process request metadata under their own terms.
- Review the provider, hosting, and email privacy terms and configure retention settings before public launch. The `/privacy` page is a starter disclosure and should be reviewed against the final deployment and Play Console Data safety answers.
- Live user maps/location sharing, messaging/files, avatar uploads, invitations, paid tiers/donations, points/missions, push notifications, configurable site-name settings, AI-helper identities, trained voice models, and voice-sample collection require additional authenticated storage, privacy/consent controls, and service configuration; they are not part of this release.

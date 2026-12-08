# TranslatoX product brief

## Product

TranslatoX is an early-stage phrase translation and language-learning companion. Its first release supports English, Norwegian, and Finnish on the web and Android, with an opt-in live conversation transcript.

## People and job

Learners, travelers, and multilingual communities use TranslatoX to express a short phrase in another language, hear the result, and keep useful translations in a personal phrase list. Contributors can contact the team to help develop the project.

## Core experience

- Choose a source and target language, then type a phrase or request speech recognition.
- Send the phrase to a server-side AI translation provider; show the result and offer spoken playback.
- Start and stop foreground conversation listening, review the original spoken text, and show translations only for supported source languages.
- Let the user assign speaker labels manually, choose an available system voice, and explicitly share a session transcript.
- Add successful translations to a device-local phrase list that can be revisited and cleared.
- Provide a landing page introducing the project, listing contributor roles, and an inquiry form routed to the project owner.
- Offer optional Supabase-backed email-link accounts and English, Norwegian, and Finnish discussion boards with human review, reports, admin controls, and private image uploads.
- Allow consent-based voice messages on community posts only after admin configuration; keep them private until post approval and delete within 30 days. Report-status notices are opt-in, in-app only, and limited to the reporter.
- Show honest project counts from persisted profile and approved-post records; do not collect visitor or conversation analytics.

## Boundaries

- The browser and Android clients must not contain AI-provider or email-provider credentials.
- Provider misconfiguration and failed delivery must be shown as errors, never simulated as success.
- Translation text is transmitted to the configured AI provider. Saved phrases are local to the browser or Android app and are not synced to an account.
- Voice recognition is opt-in, foreground-only, and requires browser microphone permission or Android microphone permission. Raw audio and session transcripts are not stored by TranslatoX.
- Speaker labels are user-entered; the app does not identify people by voice. Unsupported or unknown languages remain as original text and are not submitted for translation.
- Session transcripts remain on the device and are never shared without an explicit user action.
- System text-to-speech voices are supported. Trained voice models, donations, voice training, and sample collection are not configured.
- Audio route details are informational; microphone selection, active route, and volume remain controlled by the operating system.
- Automated content screening is not configured. Discussion submissions remain pending until an authorized moderator approves them.
- Live user maps/location sharing, direct messages/files, avatar uploads, invitations, points/missions, paid tiers, push notifications, configurable site-name settings, AI helper identities, trained voices, and voice-sample collection are not part of this release.
- The browser and Android clients must not contain AI-provider or email-provider credentials. Supabase clients use only the public anonymous key with row-level security.
- Google Play material is preparation only. Do not publish, submit, or claim a release.

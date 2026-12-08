# Changelog

Notable application changes are recorded here. Entries remain under
`Unreleased` until a release is verified; no release dates or version tags are
assigned in advance.

## Unreleased

### Added

- Initial web and Android phrase translation for English, Norwegian, and
  Finnish, with device-local phrase lists and system-voice playback.
- User-started, foreground conversation transcription that keeps original
  speech visible, translates supported languages, uses user-entered speaker
  labels, and is shared only after an explicit action.
- A contributor-focused landing page and inquiry form, plus language
  discussions, optional email-link accounts, moderation, and an admin content
  inventory.
- Project statistics based on configured, persisted data; visitor,
  conversation, donor, and user-ranking metrics are not collected.
- Contributor and security guidance in `CONTRIBUTING.md` and `SECURITY.md`.

### Configuration notes

- AI translation, inquiry delivery, and account/community services require
  their respective server-side or Supabase settings. Missing configuration is
  reported rather than simulated as success.
- No production release or store publication is recorded in this changelog.

# Contributing to TranslatoX

Thanks for your interest in helping TranslatoX. The project is early-stage and
currently focuses on English, Norwegian, and Finnish translation on the web and
Android.

## Before you start

- Check the existing product boundaries in [PRODUCT.md](PRODUCT.md) and the
  setup and privacy notes in [docs/SETUP.md](docs/SETUP.md).
- For a substantial change, open an issue first so the intended behavior and
  privacy implications can be discussed.
- Keep credentials, private user data, and real voice samples out of issues,
  pull requests, logs, screenshots, and commits.
- Do not add a service-role key, AI-provider key, or email-provider key to
  browser code, public environment variables, or source control.
- Review database migrations carefully. Do not apply a migration to a linked
  remote Supabase project without the project operator's review and approval.

## Development setup

Use Node.js 20.19 or newer and npm 10 or newer. From the repository root:

```sh
npm ci
npm test
npm run build:web
```

The web build and tests do not require provider credentials. Features that call
an unconfigured external service should report that configuration is missing;
do not replace those errors with fake success or sample user data.

To type-check and export the Android app:

```sh
npx tsc --noEmit -p apps/android/tsconfig.json
cd apps/android
npx expo export --platform android
```

Live speech recognition needs a native development build and a compatible
device. A successful JavaScript export does not verify microphone behavior on a
physical device.

## Change expectations

- Keep changes focused and follow the existing TypeScript and React patterns.
- Add focused tests for behavior that changes, including error and empty states.
- Keep the interface usable on narrow phone screens and provide accessible
  labels and feedback for controls.
- Listening must remain user-started, foreground-only, and visibly active.
  Speaker labels are entered by the user; do not infer identity from voice.
- Keep unapproved discussion content private. Administrative actions must use
  the existing authorization and row-level security rules.
- Update the relevant setup, privacy, or Play preparation documentation when
  behavior or configuration changes.

## Pull requests

Describe the user-visible change, note any configuration or migration
requirements, and list the checks you ran. Do not claim a store release or a
working external integration unless it has actually been configured and tested.

# Security policy

TranslatoX is an early-stage project. Do not use it to store or send sensitive
personal, medical, financial, or authentication information.

## Supported versions

TranslatoX has not published a release yet. This policy applies to the current
development branch; no released-version support schedule has been established.

## Reporting a vulnerability

Please report suspected security vulnerabilities privately to
[toni.salmi1986@gmail.com](mailto:toni.salmi1986@gmail.com). Include a concise
description, affected component or route, and safe reproduction details. Do not
include real credentials, private user content, or voice recordings.

Please do not publish a vulnerability or its reproduction details before the
project has had a chance to review it. This project does not currently promise a
response time or coordinated disclosure schedule.

## Security-sensitive project boundaries

- Keep OpenAI, Resend, and Supabase service-role credentials on the server or in
  the provider's secret store. Never commit them or expose them through
  `NEXT_PUBLIC_*` or `EXPO_PUBLIC_*` variables.
- A Supabase anonymous key is a public client setting only when row-level
  security is enabled and correctly configured.
- Keep community submissions and media private until an authorized moderator
  approves them. Do not bypass the existing Supabase policies in client code.
- Review each database migration and its target before applying it to a linked
  remote project.
- Listening is explicitly user-started and foreground-only. Do not add
  background or remote microphone activation, covert recording, or
  voice-based identity recognition.
- Do not add arbitrary shell commands, package installation, or skill execution
  controls to the admin interface.

See [docs/SETUP.md](docs/SETUP.md) for credential, deployment, moderation, and
retention configuration details.

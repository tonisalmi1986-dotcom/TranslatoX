# Google Play listing draft

Draft material only. This repository does not publish an app or create a release.

## Listing copy

**App name:** TranslatoX

**Short description:** Translate, hear, and keep the phrases that help you connect.

**Full description:**

Find the words that bring us closer. TranslatoX helps you translate phrases between English, Norwegian, and Finnish. Type a phrase or start a conversation transcript, read the original words, and hear supported translations with a system voice. Translations you choose to keep are collected in a phrase list on your device.

TranslatoX is an early-stage project. The app needs an internet connection and a configured translation service. Listening is started and stopped by the user, uses Android speech recognition, and requires microphone permission. TranslatoX does not store raw audio or identify speakers; speaker names are labels entered by the user. Translation text is sent to the project’s server and configured AI provider. Saved phrases and session settings stay in local app storage and are not synced to an account.

The project is expanding and welcomes customer support, community moderation, developers, art and design, language contributors, and feedback from learners.

## Release preparation

- Confirm the final app name, icon, feature graphic, and screenshots (phone and tablet layouts).
- Deploy and review the public `/privacy` page. Enter its final HTTPS URL in Play Console.
- Complete the Data safety form to match the deployed AI, hosting, speech-recognition, and inquiry services.
- Decide the target countries, store category, support contact, and age/content rating.
- Verify microphone permission disclosure, translations and voice behavior on supported Android versions, and the final Play target API requirement.
- Connect an EAS project with `eas init`, configure signing credentials, and build a production `.aab` with the `production` profile in `eas.json`.
- Run internal testing and review the Play Console pre-launch report before manually scheduling any release.

No signing key, Play Console credentials, publishing action, or release claim is included here.

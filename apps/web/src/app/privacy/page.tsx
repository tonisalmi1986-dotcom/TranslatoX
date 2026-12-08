import SiteHeader from "@/components/SiteHeader";

export default function PrivacyPage() {
  return (
    <main className="privacy-page">
      <SiteHeader />
      <article className="privacy-content page-width">
        <h1>Privacy, in plain language.</h1>
        <p className="privacy-updated">TranslatoX early-access privacy information</p>
        <h2>Translations and live listening</h2>
        <p>When you request a translation, the phrase and selected languages are sent to the TranslatoX server and its configured AI translation provider so the provider can create a result. Live listening starts only after you press Start and stops when you press Stop, leave the screen, or background the Android app. Your browser’s or Android device’s speech-recognition service processes microphone input; TranslatoX does not store raw audio. Recognized turns and transcripts exist only in the active screen session. Unsupported or unknown language turns remain as original text and are not sent for translation. Review speech-recognition and AI-provider terms before using the feature; do not record people without their knowledge or consent.</p>
        <h2>Your phrase list</h2>
        <p>Web phrases are stored in this browser’s local storage. Android phrases are stored in the app’s local device storage. They are not synced to an account. Clear the phrase list from the translator or app to remove saved entries from that device.</p>
        <h2>Local settings and sharing</h2>
        <p>Speaker labels are entered by you; the app does not identify people by voice. System voice preferences are stored locally in the browser or app. Session transcripts remain on the device and are shared only after you choose Share. Spoken playback uses the system voice and audio route currently available on your device.</p>
        <h2>Accounts and community discussions</h2>
        <p>If the project has configured Supabase, you can sign in by email link. Supabase stores your account email and public display name. Discussion posts, reports, and images you choose to upload are stored in the community service. New posts and uploaded images stay private until an authorized admin approves them; approved posts and images can be viewed publicly. Optional voice messages require a separate consent confirmation, stay private until approval, and are deleted within 30 days. Report review notices are optional, in-app only, and sent only to people who reported that post. Automatic screening is not connected, so every submission remains pending until admin review. Project statistics count registered accounts and approved posts only; visitor and conversation analytics are not collected.</p>
        <h2>Audio routes</h2>
        <p>Audio device details are shown only when your browser reports them. The current browser and Android speech APIs do not let TranslatoX select a microphone or identify the active output route. Bluetooth, wired/AUX, headphone, and speaker routing and volume remain under your operating system’s control. TranslatoX does not amplify audio above system limits.</p>
        <h2>Other features not connected</h2>
        <p>This early release does not provide live user maps or location sharing, direct messages or file sharing, avatar uploads, invitations, paid tiers or donations, points or missions, push notifications, trained voice models, or voice-sample collection. Saved phrases and conversation settings remain on your device and are not synced to an account.</p>
        <h2>Inquiries</h2>
        <p>If you send the inquiry form, your name, email address, topic, and message are delivered through the configured email service to toni.salmi1986@gmail.com so the project team can reply. The project does not use this form to create an account or subscribe you to marketing.</p>
        <h2>Hosting and contact</h2>
        <p>The website host, Supabase (when configured), and email or AI providers may process request metadata under their own privacy terms. The project does not add advertising trackers or visitor analytics. For an account or privacy request, contact <a href="mailto:toni.salmi1986@gmail.com">toni.salmi1986@gmail.com</a>.</p>
        <a className="text-link" href="/">Back to TranslatoX <span aria-hidden="true">↗</span></a>
      </article>
    </main>
  );
}

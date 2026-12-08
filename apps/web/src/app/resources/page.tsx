import SiteHeader from "@/components/SiteHeader";
import InviteButton from "@/components/InviteButton";

const REPOSITORY_URL = "https://github.com/tonisalmi1986-dotcom/TranslatoX";
const EXPO_ANDROID_GUIDE = "https://docs.expo.dev/develop/development-builds/introduction/";

export default function ResourcesPage() {
  return (
    <main className="interior-page">
      <SiteHeader />
      <article className="interior-content page-width">
        <h1>Resources for the road ahead.</h1>
        <p className="interior-lede">Use the web translator today. The Android source is public; no TranslatoX APK or Play Store release has been published yet.</p>
        <section className="resource-entry" aria-labelledby="resource-web">
          <h2 id="resource-web">Web app</h2>
          <p>Open the translator directly from the site. Translation requires the server-side provider configuration; the app reports a setup error instead of returning a sample answer.</p>
          <a className="text-link" href="/translate">Open phrase translator <span aria-hidden="true">↗</span></a>
        </section>
        <section className="resource-entry" aria-labelledby="resource-android">
          <h2 id="resource-android">Build the Android development version</h2>
          <p>TranslatoX uses native speech-recognition, so use an Expo development build—not Expo Go. Android Studio and an Android SDK are needed for a local device or emulator build; an Expo account is needed for a cloud build.</p>
          <ol className="resource-steps">
            <li>Clone the <a href={REPOSITORY_URL} target="_blank" rel="noreferrer">TranslatoX GitHub repository ↗</a> and install its npm workspaces.</li>
            <li>Configure the Android app’s API URL and the web server’s translation provider before expecting live translations.</li>
            <li>Build and install the native app using the project’s documented Expo commands.</li>
          </ol>
          <a className="text-link" href={EXPO_ANDROID_GUIDE} target="_blank" rel="noreferrer">Official Expo development-build guide <span aria-hidden="true">↗</span></a>
        </section>
        <div className="release-unavailable" role="status">
          <strong>No public Android download is available yet.</strong>
          <span>There is no verified APK, Play listing, public build artifact, or release link to download. Google Play preparation is not publication.</span>
        </div>
        <section className="resource-entry resource-share" aria-labelledby="resource-share">
          <h2 id="resource-share">Know someone who might help?</h2>
          <p>Share the project link with a language contributor, developer, artist, support volunteer, or community moderator.</p>
          <InviteButton />
        </section>
      </article>
    </main>
  );
}

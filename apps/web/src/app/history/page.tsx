import SiteHeader from "@/components/SiteHeader";

export default function HistoryPage() {
  return (
    <main className="interior-page">
      <SiteHeader />
      <article className="interior-content page-width">
        <p className="eyebrow">BUILD NOTES</p>
        <h1>Version history.</h1>
        <p className="interior-lede">A plain record of what is in the current early-access build and why it changed.</p>
        <section className="release-entry" aria-labelledby="release-current">
          <div className="release-meta"><span>0.1.0</span><span>Unreleased preview</span></div>
          <h2 id="release-current">Web and Android community preview.</h2>
          <p>Includes phrase translation and an opt-in, foreground conversation transcript, alongside account-backed language discussions, image uploads awaiting review, device compatibility details, and privacy-limited project statistics when Supabase is configured.</p>
          <h3>Why this version exists</h3>
          <p>To extend the core phrase experience with moderated community contributions while keeping listening user-started, transcripts local until explicitly shared, and usage metrics limited to persisted account and approved-post counts.</p>
          <h3>Not available in this preview</h3>
          <p>Automatic moderation is not connected, so posts require manual review. There is no public release to compare and no removed-content history is claimed.</p>
        </section>
        <p className="release-footnote">The version label matches the web and Android package metadata. This page does not announce a Google Play release.</p>
      </article>
    </main>
  );
}

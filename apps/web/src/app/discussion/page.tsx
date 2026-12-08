import SiteHeader from "@/components/SiteHeader";
import DiscussionBoard from "@/components/DiscussionBoard";

export default function DiscussionPage() {
  return (
    <main className="interior-page">
      <SiteHeader />
      <div className="interior-content page-width">
        <p className="eyebrow">A PLACE FOR WORDS</p>
        <h1>Language discussions.</h1>
        <p className="interior-lede">Ask questions and share learning ideas in English, Norwegian, and Finnish. Community posts are reviewed before they become public.</p>
        <DiscussionBoard />
      </div>
    </main>
  );
}

import SiteHeader from "@/components/SiteHeader";
import ProjectStatistics from "@/components/ProjectStatistics";

export default function StatisticsPage() {
  return (
    <main className="interior-page">
      <SiteHeader />
      <div className="interior-content page-width">
        <p className="eyebrow">TRANSPARENCY</p>
        <h1>Project statistics.</h1>
        <p className="interior-lede">Counts come from verified, persisted project records only. No sample numbers, visitor tracking, or inferred language rankings.</p>
        <ProjectStatistics />
        <section className="stats-integrity-note" aria-labelledby="stats-recognition-title">
          <h2 id="stats-recognition-title">Top contributors</h2>
          <p>Unavailable: contribution scores are not collected. Any future identity-based leaderboard would require verified contribution data and each person’s explicit opt-in.</p>
          <h2>Donor recognition</h2>
          <p>Not collected: no donation or payment service is connected, so there are no verified donor totals or names to publish.</p>
        </section>
      </div>
    </main>
  );
}

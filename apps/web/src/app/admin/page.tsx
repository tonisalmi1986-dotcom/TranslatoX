import SiteHeader from "@/components/SiteHeader";
import AdminContentOverview from "@/components/AdminContentOverview";

export default function AdminPage() {
  return (
    <main className="interior-page">
      <SiteHeader />
      <div className="interior-content page-width">
        <h1>Content overview.</h1>
        <p className="interior-lede">A private inventory of community submissions, approval state, and attached media.</p>
        <AdminContentOverview />
      </div>
    </main>
  );
}

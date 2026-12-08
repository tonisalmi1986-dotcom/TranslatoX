import SiteHeader from "@/components/SiteHeader";
import AccountPanel from "@/components/AccountPanel";

export default function AccountPage() {
  return (
    <main className="interior-page">
      <SiteHeader />
      <div className="interior-content page-width">
        <p className="eyebrow">COMMUNITY ACCESS</p>
        <h1>Your TranslatoX account.</h1>
        <AccountPanel />
      </div>
    </main>
  );
}

import SiteHeader from "@/components/SiteHeader";
import SettingsPanel from "@/components/SettingsPanel";

export default function SettingsPage() {
  return (
    <main className="interior-page">
      <SiteHeader />
      <div className="interior-content page-width">
        <h1>Settings and device compatibility.</h1>
        <p className="interior-lede">Preferences are saved in this browser. Device checks read supported APIs only and never activate the microphone or start a recording.</p>
        <SettingsPanel />
      </div>
    </main>
  );
}

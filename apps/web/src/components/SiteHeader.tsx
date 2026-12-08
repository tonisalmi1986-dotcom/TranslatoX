import NavigationDrawer from "@/components/NavigationDrawer";

export default function SiteHeader() {
  return (
    <header className="site-header page-width">
      <a className="brand-lockup" href="/" aria-label="TranslatoX home">
        <span className="brand-mark" aria-hidden="true"><i /><i /><i /></span>
        <span>TranslatoX</span>
      </a>
      <nav className="primary-nav" aria-label="Main navigation">
        <a href="/#about">The idea</a>
        <a href="/#build">Join the build</a>
        <a href="/#open-roles">Open roles</a>
        <a href="/listen">Live listen</a>
        <a className="nav-cta" href="/translate">Open translator <span aria-hidden="true">↗</span></a>
      </nav>
      <NavigationDrawer />
    </header>
  );
}

import Link from "next/link";
const links = [["About", "/about"], ["Contact", "/contact"], ["Programs", "/programs"], ["Shop", "/shop"], ["Blog", "/blog"], ["Letters", "/letters"], ["Terms", "/terms"], ["Privacy", "/privacy"]];
export function SiteFooter() {
  return (
    <footer className="site-footer">
      <img src="/brand/ella-logo.svg" alt="Ella Life" />
      <p className="font-display italic">Dream it. Write it. Plan it. Become it. Live it.</p>
      <nav aria-label="More pages">{links.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}</nav>
    </footer>
  );
}

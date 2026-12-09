import { ArrowRight } from 'lucide-react';
import { Link, NavLink, Outlet } from 'react-router';
import logoSrc from '../assets/logo-mark.webp';
import { SiteFooter } from '../components/vm/SiteFooter';

const LINKS = [
  { to: '/how-it-works', label: 'How it works' },
  { to: '/features', label: 'Features' },
  { to: '/pricing', label: 'Pricing' },
  { to: '/about', label: 'About' },
  { to: '/blog', label: 'Blog' },
  { to: '/help', label: 'Help' },
  { to: '/contact', label: 'Contact' },
];

/**
 * Public pages shell: VendorMind's LegalPage.tsx header (logo, text links, Home button) and the
 * landing footer. On phones the text links hide and the footer carries them.
 */
export function PublicLayout() {
  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', color: 'var(--text)', fontFamily: 'var(--font-sans)', display: 'flex', flexDirection: 'column' }}>
      <header style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)', padding: '1rem 1.5rem', position: 'sticky', top: 0, zIndex: 50 }}>
        <div style={{ maxWidth: 1140, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          <Link to="/" aria-label="Venddly home" style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', textDecoration: 'none' }}>
            <img src={logoSrc} alt="" style={{ width: 36, height: 24, objectFit: 'contain' }} />
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.1rem', color: 'var(--text)' }}>Venddly</span>
          </Link>
          <nav aria-label="Site" style={{ display: 'flex', alignItems: 'center', gap: '1.15rem' }}>
            {LINKS.map((l) => (
              <NavLink key={l.to} to={l.to} className="vd-public-link">
                {l.label}
              </NavLink>
            ))}
            <Link to="/login" className="vd-public-link">
              Log in
            </Link>
            <Link to="/signup" className="btn-primary" style={{ fontSize: '0.85rem', padding: '0.45rem 0.9rem', textDecoration: 'none', whiteSpace: 'nowrap' }}>
              Get started <ArrowRight size={13} />
            </Link>
          </nav>
        </div>
      </header>
      <main style={{ flex: 1, width: '100%', maxWidth: 1100, margin: '0 auto', padding: '3.5rem 1.5rem 6rem' }} className="vd-public-main">
        <Outlet />
      </main>
      <SiteFooter />
    </div>
  );
}

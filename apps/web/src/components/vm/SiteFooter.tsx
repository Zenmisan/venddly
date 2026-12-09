import { Heart } from 'lucide-react';
import { Link } from 'react-router';
import logoSrc from '../../assets/logo-mark.webp';

/** Marketing footer from VendorMind's Landing.tsx, rebranded. Shared by the landing page and the public pages. */
export function SiteFooter() {
  return (
  <footer style={{ background: 'var(--surface-0)', borderTop: '1px solid var(--border)', padding: '4.5rem 1.5rem 2.5rem' }}>
    <div style={{ maxWidth: 1140, margin: '0 auto' }}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '3rem', marginBottom: '3.5rem' }}>
        {/* Brand Column */}
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', marginBottom: '1rem' }}>
            <img src={logoSrc} alt="Venddly logo" style={{ width: 36, height: 24, objectFit: 'contain' }} />
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 800, fontSize: '1.15rem', color: 'var(--text)' }}>Venddly</span>
          </div>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-3)', lineHeight: 1.6, margin: 0 }}>
            AI sales agents for WhatsApp commerce.<br />Built for Nigerian sellers.
          </p>
        </div>

        {/* Product Links */}
        <div>
          <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '0.9rem', fontWeight: 700, margin: '0 0 1rem', color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Product</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.88rem', color: 'var(--text-3)' }}>
            <Link to="/how-it-works" style={{ color: 'inherit', textDecoration: 'none' }}>How it works</Link>
            <Link to="/features" style={{ color: 'inherit', textDecoration: 'none' }}>Features</Link>
            <Link to="/pricing" style={{ color: 'inherit', textDecoration: 'none' }}>Pricing</Link>
            <Link to="/login" style={{ color: 'inherit', textDecoration: 'none' }}>Log in</Link>
          </div>
        </div>

        {/* Company Links */}
        <div>
          <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '0.9rem', fontWeight: 700, margin: '0 0 1rem', color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Company</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.88rem', color: 'var(--text-3)' }}>
            <Link to="/about" style={{ color: 'inherit', textDecoration: 'none' }}>About</Link>
            <Link to="/blog" style={{ color: 'inherit', textDecoration: 'none' }}>Blog</Link>
            <Link to="/contact" style={{ color: 'inherit', textDecoration: 'none' }}>Contact</Link>
            <Link to="/privacy" style={{ color: 'inherit', textDecoration: 'none' }}>Privacy policy</Link>
            <Link to="/terms" style={{ color: 'inherit', textDecoration: 'none' }}>Terms of service</Link>
          </div>
        </div>

        {/* Support Links */}
        <div>
          <h4 style={{ fontFamily: 'var(--font-display)', fontSize: '0.9rem', fontWeight: 700, margin: '0 0 1rem', color: 'var(--text)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Support</h4>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem', fontSize: '0.88rem', color: 'var(--text-3)' }}>
            <a href="mailto:support@venddly.com" style={{ color: 'inherit', textDecoration: 'none' }}>support@venddly.com</a>
            <Link to="/help" style={{ color: 'inherit', textDecoration: 'none' }}>Help center</Link>
            <Link to="/demo" style={{ color: 'inherit', textDecoration: 'none' }}>Watch the demo</Link>
            <Link to="/contact" style={{ color: 'inherit', textDecoration: 'none' }}>Contact</Link>
          </div>
        </div>
      </div>

      <div style={{ borderTop: '1px solid var(--border)', paddingTop: '2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '1rem', fontSize: '0.82rem', color: 'var(--text-3)' }}>
        <p style={{ margin: 0 }}>© 2026 Venddly. All rights reserved.</p>
        <p style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '4px' }}>
          Made with <Heart size={14} color="#EF4444" fill="#EF4444" /> for Nigerian commerce.
        </p>
      </div>
    </div>
  </footer>
  );
}

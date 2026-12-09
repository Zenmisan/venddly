import { Briefcase, LifeBuoy, Mail, ShieldCheck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router';

/** Support addresses in one place. A support WhatsApp number is added once the founder confirms it. */
export const CONTACT = {
  support: 'support@venddly.com',
  sales: 'sales@venddly.com',
} as const;

const TONES = ['#818CF8', '#F59E0B', '#10B981', '#3B82F6'];

function Row({ icon: Icon, title, body, href, label, i }: { icon: LucideIcon; title: string; body: string; href: string; label: string; i: number }) {
  const c = TONES[i % TONES.length]!;
  return (
    <div className="card-raised" style={{ padding: '1.75rem', display: 'flex', gap: '1rem' }}>
      <span style={{ width: 44, height: 44, borderRadius: 12, background: `${c}1f`, color: c, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
        <Icon size={21} aria-hidden />
      </span>
      <div style={{ minWidth: 0 }}>
        <p style={{ margin: 0, fontSize: '1.05rem', fontWeight: 800 }}>{title}</p>
        <p style={{ margin: '0.35rem 0 0.75rem', fontSize: '0.92rem', color: 'var(--text-2)', lineHeight: 1.6 }}>{body}</p>
        <a href={href} style={{ color: '#818CF8', fontWeight: 700, fontSize: '0.9rem', textDecoration: 'none', wordBreak: 'break-all' }}>
          {label}
        </a>
      </div>
    </div>
  );
}

/** Contact "/contact": VendorMind LegalPage.tsx contact head and cards. */
export function ContactPage() {
  return (
    <div>
      <div style={{ textAlign: 'center', maxWidth: 720, margin: '0 auto 3.5rem' }}>
        <div className="badge" style={{ background: 'rgba(99,102,241,0.12)', color: '#818CF8', margin: '0 auto 1rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Mail size={13} /> Contact
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 800, margin: '0 0 0.75rem', letterSpacing: '-0.02em' }}>Talk to the Venddly team</h1>
        <p style={{ color: 'var(--text-2)', fontSize: '1.1rem', lineHeight: 1.6, margin: 0 }}>We read every message and reply by email.</p>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '1.5rem', maxWidth: 960, margin: '0 auto 2rem' }}>
        <Row i={0} icon={LifeBuoy} title="Help with your store" body="Setup, WhatsApp linking, orders, payouts or anything that looks wrong. Include your store name." href={`mailto:${CONTACT.support}`} label={CONTACT.support} />
        <Row i={1} icon={Briefcase} title="Sales and Enterprise" body="Many numbers, a large team or custom limits." href={`mailto:${CONTACT.sales}`} label={CONTACT.sales} />
        <Row i={2} icon={ShieldCheck} title="Privacy and your data" body="Ask for a copy of your data or for it to be deleted. Store owners can also do this in Settings." href={`mailto:${CONTACT.support}?subject=Privacy%20request`} label={CONTACT.support} />
        <Row i={3} icon={Mail} title="Payments and refunds" body="Customer payments go through Paystack to the store's bank. Buyers should contact the store first about an order." href={`mailto:${CONTACT.support}?subject=Payments`} label={CONTACT.support} />
      </div>
      <p style={{ textAlign: 'center', fontSize: '0.9rem', color: 'var(--text-3)' }}>
        Read our <Link to="/terms" style={{ color: '#818CF8' }}>Terms</Link> and <Link to="/privacy" style={{ color: '#818CF8' }}>Privacy Policy</Link>.
      </p>
    </div>
  );
}

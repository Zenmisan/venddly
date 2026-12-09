import { ArrowLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

/** VendorMind page header for sub-screens: a back link, then the title, subtitle and an optional action. */
export function DetailHeader({ back, backLabel, title, sub, action }: { back: string; backLabel: string; title: ReactNode; sub?: ReactNode; action?: ReactNode }) {
  return (
    <div className="page-header animate-fade-up" style={{ marginBottom: '1.5rem' }}>
      <Link to={back} className="vd-back-link">
        <ArrowLeft size={14} /> {backLabel}
      </Link>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
        <div style={{ minWidth: 0 }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, margin: 0 }}>{title}</h1>
          {sub && <p style={{ fontSize: '0.82rem', color: 'var(--text-3)', marginTop: '0.25rem' }}>{sub}</p>}
        </div>
        {action}
      </div>
    </div>
  );
}

/** VendorMind inline alert (the Wallet notice look). */
export function Notice({ tone, title, body }: { tone: 'danger' | 'warning' | 'success' | 'info'; title: ReactNode; body?: ReactNode }) {
  const c = { danger: '#ef4444', warning: '#d97706', success: '#16a34a', info: '#818CF8' }[tone];
  return (
    <div role={tone === 'danger' ? 'alert' : 'status'} className="card" style={{ padding: '0.9rem 1.1rem', borderColor: `color-mix(in srgb, ${c} 35%, transparent)`, background: `color-mix(in srgb, ${c} 8%, var(--surface))` }}>
      <p style={{ margin: 0, fontWeight: 700, fontSize: '0.88rem', color: c }}>{title}</p>
      {body && <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: 'var(--text-2)' }}>{body}</p>}
    </div>
  );
}

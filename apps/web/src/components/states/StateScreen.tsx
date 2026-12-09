import type { LucideIcon } from 'lucide-react';
import { CloudOff, Lock, TriangleAlert, Wrench, WifiOff } from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import markUrl from '../../assets/logo-mark.webp';
import { cn } from '../../lib/cn';
import { Banner } from '../ui/Banner';

/** Centred state in VendorMind's empty-state style: icon tile, display title, body, one action. */
export function StateScreen({ icon: Icon, title, body, action, tone = 'accent', className }: { icon: LucideIcon; title: string; body: ReactNode; action?: ReactNode; tone?: 'accent' | 'danger'; className?: string }) {
  const c = tone === 'danger' ? '#ef4444' : '#818CF8';
  return (
    <div className={cn('flex flex-1 flex-col items-center justify-center px-6 py-16 text-center', className)} role="status">
      <span style={{ width: 60, height: 60, borderRadius: 16, display: 'flex', alignItems: 'center', justifyContent: 'center', background: `color-mix(in srgb, ${c} 14%, transparent)`, border: `1px solid color-mix(in srgb, ${c} 28%, transparent)`, marginBottom: '1.1rem' }}>
        <Icon size={26} color={c} strokeWidth={1.75} aria-hidden />
      </span>
      <p style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800, margin: '0 0 0.4rem' }}>{title}</p>
      <p style={{ fontSize: '0.9rem', color: 'var(--text-2)', maxWidth: 400, margin: 0, lineHeight: 1.6 }}>{body}</p>
      {action && <div style={{ marginTop: '1.4rem' }}>{action}</div>}
    </div>
  );
}

/** Whole-page state (404, error, signed out, maintenance): VendorMind logo bar, then the state in a raised card. */
export function StatePage({ children }: { children: ReactNode }) {
  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', display: 'flex', flexDirection: 'column' }}>
      <header style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)', padding: '1rem 1.5rem' }}>
        <a href="/" aria-label="Venddly home" style={{ display: 'inline-flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
          <img src={markUrl} alt="" style={{ width: 34, height: 22, objectFit: 'contain' }} />
          <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', color: 'var(--text)' }}>Venddly</span>
        </a>
      </header>
      <main style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '2rem 1.25rem' }}>
        <div className="card-raised animate-fade-up" style={{ width: '100%', maxWidth: 480 }}>
          {children}
        </div>
      </main>
    </div>
  );
}

export const STATE_ICONS = { error: TriangleAlert, offline: WifiOff, signedOut: Lock, maintenance: Wrench, unreachable: CloudOff };

export function useOnline() {
  const [online, setOnline] = useState(() => (typeof navigator === 'undefined' ? true : navigator.onLine));
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);
  return online;
}

/** Offline notice above the page; cached data stays on screen. */
export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return <Banner tone="warning" title="You are offline" body="Showing what we saved. New chats and orders appear when you reconnect." />;
}

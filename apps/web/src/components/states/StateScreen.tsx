import type { LucideIcon } from 'lucide-react';
import { CloudOff, Lock, TriangleAlert, Wrench, WifiOff } from 'lucide-react';
import type { ReactNode } from 'react';
import { useEffect, useState } from 'react';
import { cn } from '../../lib/cn';

/** Centred state from Figma "States" (16:2239): icon tile, title, body, one action. */
export function StateScreen({ icon: Icon, title, body, action, tone = 'accent', className }: { icon: LucideIcon; title: string; body: ReactNode; action?: ReactNode; tone?: 'accent' | 'danger'; className?: string }) {
  return (
    <div className={cn('flex flex-1 flex-col items-center justify-center gap-3 px-6 py-16 text-center', className)} role="status">
      <span className={cn('flex size-16 items-center justify-center rounded-full', tone === 'danger' ? 'bg-danger-subtle text-danger' : 'bg-accent-subtle text-accent')}>
        <Icon className="size-7" strokeWidth={1.5} aria-hidden />
      </span>
      <p className="type-title">{title}</p>
      <p className="type-body-sm max-w-sm text-fg-secondary">{body}</p>
      {action && <div className="pt-1">{action}</div>}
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

/** Figma "State / Offline": amber card above the page; cached data stays on screen. */
export function OfflineBanner() {
  const online = useOnline();
  if (online) return null;
  return (
    <div className="flex flex-col gap-1 rounded-lg bg-warning-subtle p-4" role="status">
      <p className="type-subtitle">You are offline</p>
      <p className="type-body-sm text-fg-secondary">Showing what we saved. New chats and orders appear when you reconnect.</p>
    </div>
  );
}

import { useQuery } from '@tanstack/react-query';
import { Link, useMatch } from 'react-router';
import { api } from '../../api';
import { getStatusStrip, queryKeys } from '../../api/endpoints';
import { Banner, type BannerTone } from '../../components/ui/Banner';
import { buttonClass } from '../../components/ui/Button';
import { copy } from '../../copy/en';
import { cn } from '../../lib/cn';
import { useActiveStore } from '../../state/StoreContext';
import { type BannerKind, type BannerSeverity, deriveStatusStrip, type StripState } from './deriveStatusStrip';

// Figma Design System > Status strip (node 2:64): Connected, Disconnected, Paused.
const stripBg: Record<StripState, string> = {
  connected: 'bg-success-subtle',
  disconnected: 'bg-danger-subtle',
  paused: 'bg-warning-subtle',
};
const dotBg: Record<StripState, string> = {
  connected: 'bg-success',
  disconnected: 'bg-danger',
  paused: 'bg-warning',
};

function useStatusStrip() {
  const { store } = useActiveStore();
  return useQuery({
    queryKey: queryKeys.statusStrip(store.id),
    queryFn: () => getStatusStrip(api, store.id),
    refetchInterval: 30_000,
  });
}

/** Persistent strip above every merchant screen: WhatsApp and AI state at a glance. */
export function StatusStrip() {
  const { data } = useStatusStrip();
  if (!data) return <div className="h-9 bg-subtle" aria-hidden />;
  const view = deriveStatusStrip(data);
  const label = <span className="type-label min-w-0 flex-1 truncate text-fg">{view.whatsapp.label}</span>;

  return (
    <div role="status" aria-label="Store status" className={cn('flex items-center gap-2 px-4 py-2', stripBg[view.state])}>
      <span className={cn('size-2 shrink-0 rounded-full', dotBg[view.state])} aria-hidden />
      {view.state === 'disconnected' ? (
        <Link to="/app/settings/whatsapp" className="flex min-w-0 flex-1 underline-offset-2 hover:underline">
          {label}
        </Link>
      ) : (
        label
      )}
      {/* Usage needs room; the phone strip keeps to the Figma two-part layout. */}
      <span className={cn('type-caption hidden whitespace-nowrap text-fg-secondary lg:inline', view.usage.tone === 'warning' && 'text-warning')}>
        {view.usage.label}
      </span>
      <span className="type-caption whitespace-nowrap text-fg">{view.ai.label}</span>
    </div>
  );
}

const bannerTone: Record<BannerSeverity, BannerTone> = { critical: 'danger', high: 'warning', medium: 'warning' };

const bannerContent: Record<BannerKind, { copy: { title: string; body: string; action: string }; to: string }> = {
  WHATSAPP_DISCONNECTED: { copy: copy.banners.whatsappDisconnected, to: '/app/settings/whatsapp' },
  AI_PAUSED_BY_CREDITS: { copy: copy.banners.aiPausedByCredits, to: '/app/money/top-up' },
  PAYOUT_NOT_SET_UP: { copy: copy.banners.payoutNotSetUp, to: '/app/settings/payout' },
  IN_HEADROOM: { copy: copy.banners.inHeadroom, to: '/app/settings/plan' },
};

/** The single most urgent global banner, shown at the top of the page content. */
export function GlobalBanner() {
  const { data } = useStatusStrip();
  const onHome = useMatch({ path: '/app', end: true }) !== null;
  if (!data) return null;
  const { banner } = deriveStatusStrip(data);
  if (!banner) return null;
  // Home's "Finish setting up" card already asks for the bank account (Figma Home has no banner).
  if (onHome && banner.kind === 'PAYOUT_NOT_SET_UP') return null;
  const content = bannerContent[banner.kind];
  return (
    <Banner
      tone={bannerTone[banner.severity]}
      title={content.copy.title}
      body={content.copy.body}
      action={
        <Link to={content.to} className={buttonClass({ size: 'sm', variant: banner.severity === 'critical' ? 'danger' : 'primary' })}>
          {content.copy.action}
        </Link>
      }
    />
  );
}

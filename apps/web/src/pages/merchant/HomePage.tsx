import { useQuery } from '@tanstack/react-query';
import { formatNairaFromKobo } from '@venddly/shared';
import { ArrowRight, Sparkles } from 'lucide-react';
import { Fragment } from 'react';
import { Link } from 'react-router';
import { api } from '../../api';
import { getHome, getStatusStrip, queryKeys } from '../../api/endpoints';
import type { NeedsYouItem, SetupChecklistItem } from '../../api/types';
import { ChevronRightIcon } from '../../components/icons/TabIcons';
import { Badge } from '../../components/ui/Badge';
import { Button, buttonClass } from '../../components/ui/Button';
import { Card, CardTitle } from '../../components/ui/Card';
import { Skeleton } from '../../components/ui/Skeleton';
import { STATE_ICONS, StateScreen } from '../../components/states/StateScreen';
import { StatCard } from '../../components/ui/StatCard';
import { cn } from '../../lib/cn';
import { useActiveStore } from '../../state/StoreContext';

function greeting(date = new Date()): string {
  const h = date.getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

function needsYouLink(item: NeedsYouItem): string {
  switch (item.type) {
    case 'HANDOFF':
    case 'REFUND_REQUEST':
      return `/app/inbox/${item.entityId}`;
    case 'LOW_STOCK':
      return `/app/catalog/${item.entityId}`;
    case 'ORDER_APPROVAL':
      return `/app/orders/${item.entityId}`;
    case 'DISPUTE':
      return '/app/money';
  }
}

/** What "Finish setting up" says and does for the next unfinished item. */
const SETUP_NEXT: Record<string, { next: string; action: string; to: string; why: string }> = {
  whatsapp: { next: 'link your WhatsApp so the AI can reply.', action: 'Link WhatsApp', to: '/app/settings/whatsapp', why: 'Let the AI reply on your number.' },
  products: { next: 'add products so the AI can sell them.', action: 'Add products', to: '/app/catalog/new', why: 'So the AI can sell them.' },
  payout: { next: 'add your bank account to get paid.', action: 'Add bank account', to: '/app/settings/payout', why: 'Set up where payouts go.' },
  'ignore-list': { next: 'protect your personal chats.', action: 'Protect chats', to: '/app/settings/protected-chats', why: 'Keep personal chats away from the AI.' },
  'go-live': { next: 'turn your AI on for customers.', action: 'Go live', to: '/onboarding/go-live', why: 'Turn your AI on for customers.' },
};

const setupStep = (i: SetupChecklistItem) =>
  SETUP_NEXT[i.id] ?? { next: `${i.label.toLowerCase()}.`, action: i.label, to: '/app/settings', why: '' };

/** Desktop "Setup checklist" (Figma 27:1731): every unfinished item with Start. */
function SetupListCard({ items }: { items: SetupChecklistItem[] }) {
  const done = items.filter((i) => i.done).length;
  const todo = items.filter((i) => !i.done);
  if (todo.length === 0) return null;
  return (
    <Card className="flex flex-col gap-3 p-6">
      <div className="flex items-center gap-1">
        <CardTitle className="flex-1">Finish setting up</CardTitle>
        <Badge tone="accent">
          {done} of {items.length}
        </Badge>
      </div>
      <p className="type-body-sm text-fg-secondary">Complete the remaining steps to get the most out of Venddly.</p>
      {todo.map((i) => {
        const step = setupStep(i);
        return (
          <Fragment key={i.id}>
            <div className="h-px bg-line" aria-hidden />
            <div className="flex items-center gap-3">
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="type-label">{step.action}</span>
                {step.why && <span className="type-body-sm text-fg-secondary">{step.why}</span>}
              </div>
              <Link to={step.to} className={cn(buttonClass({ variant: 'ghost' }), 'shrink-0 gap-3 px-3')}>
                Start <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden />
              </Link>
            </div>
          </Fragment>
        );
      })}
    </Card>
  );
}

function SetupCard({ items }: { items: SetupChecklistItem[] }) {
  const done = items.filter((i) => i.done).length;
  const next = items.find((i) => !i.done);
  if (!next) return null;
  const step = setupStep(next);

  return (
    <Card className="flex flex-col gap-2">
      <div className="flex items-center gap-2">
        <CardTitle className="flex-1">Finish setting up</CardTitle>
        <Badge tone="accent">
          {done} of {items.length}
        </Badge>
      </div>
      <p className="type-body-sm text-fg-secondary">Next: {step.next}</p>
      <Link to={step.to} className={cn(buttonClass({ variant: 'secondary' }), 'w-full')}>
        {step.action}
      </Link>
    </Card>
  );
}

function NeedsYouCard({ items }: { items: NeedsYouItem[] }) {
  return (
    <Card className="flex flex-col gap-1 lg:gap-3 lg:p-6">
      <div className="flex items-center gap-2">
        <h2 className="type-title flex-1">Needs you</h2>
        <Badge tone="warning">{items.length} waiting</Badge>
      </div>
      <p className="type-body-sm hidden text-fg-secondary lg:block">These conversations are waiting on a decision from you.</p>
      {items.map((item, i) => (
        <Fragment key={`${item.type}-${item.entityId}`}>
          <div className="h-px bg-line" aria-hidden />
          <Link
            to={needsYouLink(item)}
            className={cn(
              'flex items-center gap-2 rounded-md py-2',
              // The newest item is highlighted on the phone design; desktop rows are plain.
              i === 0 && 'bg-accent-subtle px-3 lg:bg-transparent lg:px-0',
              'lg:gap-3 lg:py-0',
            )}
          >
            <span className="flex min-w-0 flex-1 flex-col gap-1">
              <span className="type-label truncate text-fg">{item.title}</span>
              {item.detail && <span className="type-body-sm text-fg-secondary">{item.detail}</span>}
            </span>
            <ChevronRightIcon className="shrink-0 text-fg-secondary lg:hidden" aria-hidden />
            <span className={cn(buttonClass({ variant: 'ghost' }), 'hidden shrink-0 gap-3 px-3 lg:inline-flex')}>
              Open <ArrowRight className="size-4" strokeWidth={1.5} aria-hidden />
            </span>
          </Link>
        </Fragment>
      ))}
    </Card>
  );
}

/** Home: phone from "Venddly Mobile · Home" (27:2252), desktop from "Venddly Web · Home" (27:1606). */
export function HomePage() {
  const { me, store } = useActiveStore();
  const { data, isPending, isError, refetch } = useQuery({ queryKey: queryKeys.home(store.id), queryFn: () => getHome(api, store.id) });
  const { data: strip } = useQuery({ queryKey: queryKeys.statusStrip(store.id), queryFn: () => getStatusStrip(api, store.id) });
  const firstName = me.user.name?.split(' ')[0];

  if (isError && !data) {
    return (
      <StateScreen
        icon={STATE_ICONS.error}
        title="Something went wrong"
        body="We could not load your store overview. Check your connection and try again."
        action={<Button onClick={() => void refetch()}>Try again</Button>}
      />
    );
  }

  // Figma "Home · Loading" (29:2009).
  if (isPending || !data) {
    const line = (w: string) => <Skeleton className={`h-3 ${w}`} />;
    return (
      <div className="flex flex-col gap-4 lg:gap-6" aria-busy>
        <div className="flex flex-col gap-1">
          <h1 className="type-display">Home</h1>
          <p className="type-body-sm text-fg-secondary">Loading your store overview...</p>
        </div>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className={`flex flex-col gap-3 rounded-lg border border-line bg-surface p-4 ${i > 1 ? 'hidden lg:flex' : ''}`}>
              {line('w-1/2')}
              <Skeleton className="h-6 w-3/4" />
            </div>
          ))}
        </div>
        <div className="flex flex-col rounded-lg border border-line bg-surface p-4">
          {[0, 1, 2].map((i) => (
            <div key={i} className="flex items-center gap-3 border-t border-line py-4 first:border-0">
              <div className="flex flex-1 flex-col gap-2">
                {line('w-1/2')}
                {line('w-3/4')}
              </div>
              <Skeleton className="h-6 w-12 rounded-full" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const usageStat =
    strip === undefined
      ? null
      : strip.usagePercent === null
        ? { label: 'AI credits', value: strip.creditsRemaining.toLocaleString('en-NG') } // PAYG: exact number, never a percentage
        : { label: 'AI conversations', value: `${strip.usagePercent}%` };

  const briefingAndChats = (
    <>
      {data.latestBriefing && (
        <Card className="flex flex-col gap-2">
          <CardTitle className="flex items-center gap-2">
            <Sparkles className="size-4 text-accent" strokeWidth={1.5} aria-hidden /> Zinc daily briefing
          </CardTitle>
          <p className="type-body-sm text-fg-secondary">{data.latestBriefing.summary}</p>
        </Card>
      )}
      {data.recentChats.length > 0 && (
        <Card className="flex flex-col gap-1">
          <CardTitle>Recent chats</CardTitle>
          {data.recentChats.map((c) => (
            <Fragment key={c.conversationId}>
              <div className="h-px bg-line" aria-hidden />
              <Link to={`/app/inbox/${c.conversationId}`} className="flex items-center gap-2 py-2">
                <span className="flex min-w-0 flex-1 flex-col gap-1">
                  <span className="type-label truncate">{c.customerName}</span>
                  <span className="type-body-sm truncate text-fg-secondary">{c.stateLabel}</span>
                </span>
                {c.orderTotalKobo !== null && <span className="type-label">{formatNairaFromKobo(c.orderTotalKobo)}</span>}
                <ChevronRightIcon className="shrink-0 text-fg-secondary" aria-hidden />
              </Link>
            </Fragment>
          ))}
        </Card>
      )}
    </>
  );

  return (
    <div className="flex flex-col gap-4 lg:gap-6">
      <header className="flex flex-col gap-1">
        <h1 className="type-display">
          {greeting()}
          {firstName ? `, ${firstName}` : ''}
        </h1>
        <p className="type-body-sm text-fg-secondary">
          <span className="lg:hidden">Your store at a glance.</span>
          <span className="hidden lg:inline">Here is what needs your attention in the store today.</span>
        </p>
      </header>

      {/* Phone: Figma "Venddly Mobile · Home" (27:2252). */}
      <div className="flex flex-col gap-4 lg:hidden">
        {data.needsYou.length > 0 && <NeedsYouCard items={data.needsYou} />}
        <div className="grid grid-cols-2 gap-2">
          <StatCard label="Sales today" value={formatNairaFromKobo(data.todaySalesKobo)} />
          <StatCard label="Orders" value={String(data.todayOrdersCount)} />
        </div>
        <SetupCard items={data.setupChecklist} />
        {/* Not on the Figma phone Home: kept from the brief, styled with the same parts. */}
        {briefingAndChats}
      </div>

      {/* Desktop: Figma "Venddly Web · Home" (27:1606). */}
      <div className="hidden flex-col gap-6 lg:flex">
        <div className="grid grid-cols-4 gap-3">
          <StatCard label="Sales today" value={formatNairaFromKobo(data.todaySalesKobo)} />
          <StatCard label="Orders" value={String(data.todayOrdersCount)} />
          {usageStat && <StatCard label={usageStat.label} value={usageStat.value} />}
          <StatCard label="Needs you" value={String(data.needsYou.length)} />
        </div>
        <div className="flex items-start gap-4">
          <div className="min-w-0 flex-1">
            {data.needsYou.length > 0 ? (
              <NeedsYouCard items={data.needsYou} />
            ) : (
              <Card className="p-6">
                <CardTitle>Nothing needs you</CardTitle>
                <p className="type-body-sm mt-1 text-fg-secondary">Your AI is handling every chat right now.</p>
              </Card>
            )}
          </div>
          {data.setupChecklist.some((i) => !i.done) && (
            <div className="w-[300px] shrink-0">
              <SetupListCard items={data.setupChecklist} />
            </div>
          )}
        </div>
        <div className="grid grid-cols-2 items-start gap-4">{briefingAndChats}</div>
      </div>
    </div>
  );
}

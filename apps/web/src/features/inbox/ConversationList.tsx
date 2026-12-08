import { Search } from 'lucide-react';
import { Fragment, useState } from 'react';
import { Link, NavLink, useSearchParams } from 'react-router';
import { ChevronRightIcon } from '../../components/icons/TabIcons';
import { Badge } from '../../components/ui/Badge';
import { buttonClass } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { cn } from '../../lib/cn';
import { INBOX_FILTERS, conversationBadge, customerName, previewText } from './inboxModel';
import { useConversations } from './useInboxData';

/** Search, filter chips and rows: Figma "Venddly Mobile · Inbox" (27:2256) and the desktop list column. */
export function ConversationList({ whatsappDown, compact = false }: { whatsappDown: boolean; compact?: boolean }) {
  const [params, setParams] = useSearchParams();
  const filterId = params.get('filter') ?? 'all';
  const filter = INBOX_FILTERS.find((f) => f.id === filterId) ?? INBOX_FILTERS[0];
  const [q, setQ] = useState(() => params.get('q') ?? '');
  const { data, isPending, isError, refetch } = useConversations(filter.api, q.trim());
  const visibleFilters = compact ? INBOX_FILTERS.filter((f) => f.id !== 'ai') : INBOX_FILTERS;

  return (
    <div className="flex min-h-0 flex-col gap-3">
      <label className="flex items-center gap-2 rounded-md bg-subtle px-4 py-3">
        <Search className="size-4 text-fg-secondary" strokeWidth={1.5} aria-hidden />
        <span className="sr-only">Search chats</span>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search chats"
          className="type-body-sm min-w-0 flex-1 bg-transparent text-fg outline-none placeholder:text-fg-secondary"
        />
      </label>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Filter chats">
        {visibleFilters.map((f) => (
          <button
            key={f.id}
            type="button"
            aria-pressed={f.id === filter.id}
            onClick={() => setParams(f.id === 'all' ? {} : { filter: f.id }, { replace: true })}
            className={cn(
              'type-caption rounded-full px-2 py-1',
              f.id === filter.id ? 'bg-accent-subtle text-accent' : 'bg-subtle text-fg-secondary',
            )}
          >
            {f.label}
          </button>
        ))}
      </div>

      {isPending ? (
        <div className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-4" aria-busy aria-label="Loading conversations">
          {Array.from({ length: 5 }, (_, i) => (
            <div key={i} className="flex items-center gap-3">
              <div className="flex flex-1 flex-col gap-2">
                <Skeleton className="h-3 w-1/3" />
                <Skeleton className="h-3 w-2/3" />
              </div>
              <Skeleton className="h-5 w-10 rounded-full" />
            </div>
          ))}
        </div>
      ) : isError ? (
        <div className="flex flex-col items-start gap-2 rounded-lg border border-line bg-surface p-4">
          <p className="type-label">We could not load your chats.</p>
          <button type="button" className={buttonClass({ variant: 'secondary', size: 'sm' })} onClick={() => void refetch()}>
            Try again
          </button>
        </div>
      ) : data.items.length === 0 ? (
        whatsappDown ? null : <NoChats searching={Boolean(q) || filter.id !== 'all'} />
      ) : (
        <ul className={cn('flex flex-col rounded-lg border border-line bg-surface p-4', compact && 'border-0 p-0')}>
          {data.items.map((c, i) => {
            const badge = conversationBadge(c);
            return (
              <Fragment key={c.id}>
                {i > 0 && <li aria-hidden className={cn('my-1 h-px bg-line', compact && 'bg-transparent')} />}
                <li>
                  <NavLink
                    to={`/app/inbox/${c.id}${filter.id === 'all' ? '' : `?filter=${filter.id}`}`}
                    className={({ isActive }) =>
                      cn(
                        'flex items-center gap-2 rounded-md px-2 py-2',
                        isActive && 'bg-accent-subtle',
                        !isActive && c.state === 'HANDOFF' && !compact && 'bg-accent-subtle',
                        compact && !isActive && 'hover:bg-subtle',
                      )
                    }
                  >
                    <span className="flex min-w-0 flex-1 flex-col gap-1">
                      <span className="type-label truncate text-fg">{customerName(c)}</span>
                      <span className="type-body-sm line-clamp-2 text-fg-secondary">{previewText(c)}</span>
                    </span>
                    <Badge tone={badge.tone}>{badge.label}</Badge>
                    {!compact && <ChevronRightIcon className="shrink-0 text-fg-secondary" aria-hidden />}
                  </NavLink>
                </li>
              </Fragment>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function NoChats({ searching }: { searching: boolean }) {
  if (searching) return <p className="type-body-sm px-1 text-fg-secondary">No chats match. Try another name or filter.</p>;
  return (
    <div className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-6">
      <div className="flex items-center gap-2">
        <span className="flex size-10 items-center justify-center rounded-md bg-accent-subtle text-accent">
          <svg viewBox="0 0 20 20" className="size-5" fill="none" stroke="currentColor" strokeWidth={1.5} aria-hidden>
            <path d="M4 5h12v8H8l-4 3V5z" strokeLinejoin="round" />
          </svg>
        </span>
        <Badge tone="accent">WhatsApp inbox</Badge>
      </div>
      <p className="type-title">No chats yet</p>
      <p className="type-body-sm text-fg-secondary">When customers message your WhatsApp, their conversations appear here.</p>
    </div>
  );
}

/** Figma "Inbox · WhatsApp disconnected" (29:1545). */
export function InboxDisconnected() {
  return (
    <div className="flex flex-col items-start gap-2 rounded-lg border border-line bg-warning-subtle p-6">
      <p className="type-caption uppercase text-warning">Connection required</p>
      <p className="type-title">WhatsApp disconnected</p>
      <p className="type-body-sm text-fg-secondary">Venddly can't receive or reply to new chats until you link WhatsApp again.</p>
      <Link to="/app/settings/whatsapp" className={cn(buttonClass(), 'mt-2')}>
        Reconnect WhatsApp
      </Link>
    </div>
  );
}

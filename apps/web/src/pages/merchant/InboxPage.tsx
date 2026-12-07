import { useQuery } from '@tanstack/react-query';
import { MessageSquare } from 'lucide-react';
import { useLocation, useParams } from 'react-router';
import { api } from '../../api';
import { getStatusStrip, queryKeys } from '../../api/endpoints';
import { ConversationList, InboxDisconnected } from '../../features/inbox/ConversationList';
import { ConversationThread, CustomerPanel } from '../../features/inbox/ConversationThread';
import { useInboxSocket } from '../../features/inbox/useInboxData';
import { cn } from '../../lib/cn';
import { useActiveStore } from '../../state/StoreContext';

/**
 * Inbox. Phone: list (Figma 27:2256), then the chat full screen (27:2260).
 * Desktop: three columns, list, chat, customer (Figma "Venddly Web · Inbox", 27:1611).
 */
export function InboxPage() {
  const { conversationId } = useParams();
  const { search } = useLocation();
  const { store } = useActiveStore();
  useInboxSocket();
  const { data: strip } = useQuery({ queryKey: queryKeys.statusStrip(store.id), queryFn: () => getStatusStrip(api, store.id) });
  const whatsappDown = strip?.whatsappStatus === 'DISCONNECTED' || strip?.whatsappStatus === 'LOGGED_OUT';
  const backTo = `/app/inbox${search}`;

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-4 lg:gap-6">
      <header className={cn('flex flex-col gap-1', conversationId && 'hidden lg:flex')}>
        <h1 className="type-display">Inbox</h1>
        <p className="type-body-sm text-fg-secondary">
          {whatsappDown ? 'Reconnect to see and answer new chats.' : 'See what your AI is handling and where you are needed.'}
        </p>
      </header>

      {whatsappDown && !conversationId && <InboxDisconnected />}

      {/* Phone */}
      <div className="flex min-h-0 flex-1 flex-col lg:hidden">
        {conversationId ? (
          <ConversationThread id={conversationId} backTo={backTo} />
        ) : (
          <ConversationList whatsappDown={whatsappDown} />
        )}
      </div>

      {/* Desktop */}
      <div className="hidden min-h-[560px] flex-1 gap-3 lg:grid lg:grid-cols-[246px_minmax(0,1fr)_210px] xl:grid-cols-[280px_minmax(0,1fr)_240px]">
        <section className="overflow-y-auto rounded-lg border border-line bg-surface p-4" aria-label="Chats">
          <ConversationList whatsappDown={whatsappDown} compact />
        </section>
        <section className="flex min-h-0 flex-col rounded-lg border border-line bg-surface p-4" aria-label="Conversation">
          {conversationId ? (
            <ConversationThread id={conversationId} backTo={backTo} />
          ) : (
            <div className="flex flex-1 flex-col items-center justify-center gap-2 text-center">
              <MessageSquare className="size-8 text-fg-secondary" strokeWidth={1.5} aria-hidden />
              <p className="type-label">Choose a chat</p>
              <p className="type-body-sm max-w-xs text-fg-secondary">Pick a conversation on the left to read it or reply.</p>
            </div>
          )}
        </section>
        <aside className="rounded-lg border border-line bg-surface p-4" aria-label="Customer">
          {conversationId ? <CustomerPanel id={conversationId} /> : <p className="type-body-sm text-fg-secondary">Customer details show here.</p>}
        </aside>
      </div>
    </div>
  );
}

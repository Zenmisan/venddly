import { formatNairaFromKobo } from '@venddly/shared';
import { ArrowLeft, Check, MoreVertical } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router';
import type { ConversationDetail } from '../../api/inbox';
import { Badge } from '../../components/ui/Badge';
import { Banner } from '../../components/ui/Banner';
import { Button, buttonClass } from '../../components/ui/Button';
import { ChatBubble } from '../../components/ui/ChatBubble';
import { Skeleton } from '../../components/ui/Skeleton';
import { cn } from '../../lib/cn';
import { chatControl, customerName, senderView } from './inboxModel';
import { useConversation, useInboxActions } from './useInboxData';

/**
 * One conversation: Figma "Chat · You're replying" (27:2260), "Chat · AI resumed" (27:2264),
 * "Inbox · Needs you" (29:1347). Phone: full screen with back. Desktop: the middle column.
 */
export function ConversationThread({ id, backTo, aiName }: { id: string; backTo: string; aiName?: string | null }) {
  const { data, isPending, isError, refetch } = useConversation(id);
  if (isPending) {
    return (
      <div className="flex flex-1 flex-col gap-3 p-4" aria-busy>
        <Skeleton className="h-8 w-40" />
        <Skeleton className="h-16 w-2/3" />
        <Skeleton className="ml-auto h-16 w-2/3" />
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="flex flex-1 flex-col items-start gap-2 p-4">
        <p className="type-label">We could not open this chat.</p>
        <Button variant="secondary" size="sm" onClick={() => void refetch()}>
          Try again
        </Button>
      </div>
    );
  }
  return <Thread key={id} detail={data} backTo={backTo} aiName={aiName} />;
}

function Thread({ detail, backTo, aiName }: { detail: ConversationDetail; backTo: string; aiName?: string | null }) {
  const c = detail.conversation;
  const name = customerName(c);
  const control = chatControl(c, name);
  const actions = useInboxActions(c.id);
  const [draft, setDraft] = useState('');
  const [composing, setComposing] = useState(control.action === 'compose');
  const [error, setError] = useState<string>();
  const [justSent, setJustSent] = useState(false);
  const [justResumed, setJustResumed] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'end' });
  }, [detail.messages.length]);
  useEffect(() => {
    if (control.action === 'compose') setComposing(true);
  }, [control.action]);

  const fail = () => setError('That did not go through. Check your connection and try again.');

  const send = async () => {
    const text = draft.trim();
    if (!text) return;
    setError(undefined);
    try {
      await actions.send.mutateAsync(text);
      setDraft('');
      setJustSent(true);
      setJustResumed(false);
    } catch {
      fail();
    }
  };
  const takeOver = async () => {
    setError(undefined);
    try {
      await actions.takeOver.mutateAsync();
      setComposing(true);
      setJustResumed(false);
    } catch {
      fail();
    }
  };
  const resume = async () => {
    setError(undefined);
    try {
      await actions.resume.mutateAsync();
      setComposing(false);
      setJustSent(false);
      setJustResumed(true);
    } catch {
      fail();
    }
  };

  const showComposer = composing && control.action !== 'none' && control.action !== 'take-over';

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3 lg:bg-transparent lg:px-0 lg:pb-4 lg:pt-0">
        <Link to={backTo} aria-label="Back to chats" className="flex size-11 items-center justify-center rounded-full bg-subtle lg:hidden">
          <ArrowLeft className="size-5" strokeWidth={1.5} />
        </Link>
        <div className="flex min-w-0 flex-1 flex-col">
          <h1 className="type-title truncate">{name}</h1>
          <p className="type-caption hidden text-fg-secondary lg:block">WhatsApp conversation</p>
        </div>
        <Badge tone={control.badge.tone}>{justResumed && control.action === 'take-over' ? 'AI replying' : control.badge.label}</Badge>
        <Link to={`/app/inbox/${c.id}/options`} aria-label="Chat options" className="flex size-11 items-center justify-center rounded-full hover:bg-subtle">
          <MoreVertical className="size-5" strokeWidth={1.5} />
        </Link>
      </header>

      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 py-4 lg:px-0" aria-live="polite">
        {control.banner && (
          <div className="flex flex-col gap-2 rounded-lg bg-warning-subtle p-4">
            <p className="type-subtitle">{control.banner.title}</p>
            <p className="type-body-sm text-fg">
              {justSent ? 'Your message was sent. ' : ''}
              {control.banner.body}
            </p>
            {control.banner.resume && (
              <Button variant="secondary" className="self-start" loading={actions.resume.isPending} onClick={() => void resume()}>
                Resume AI
              </Button>
            )}
          </div>
        )}
        {justResumed && control.action === 'take-over' && (
          <div className="flex flex-col gap-1 rounded-lg bg-success-subtle p-4">
            <p className="type-subtitle">AI resumed for this chat</p>
            <p className="type-body-sm text-fg">The AI will handle new replies. You can take over again at any time.</p>
          </div>
        )}
        {error && <Banner tone="danger" title={error} />}

        {detail.messages.map((m) => {
          const v = senderView(m.sender, aiName);
          if (v.bubble === 'system') {
            return (
              <p key={m.id} className="type-caption self-center rounded-full bg-subtle px-3 py-1 text-fg-secondary">
                {m.content}
              </p>
            );
          }
          return (
            <ChatBubble key={m.id} sender={v.bubble} label={v.label} className="lg:max-w-[360px]">
              {m.content}
            </ChatBubble>
          );
        })}
        {justSent && (
          <p className="type-caption flex items-center gap-1 self-end text-accent">
            <Check className="size-4" strokeWidth={1.5} aria-hidden /> Sent
          </p>
        )}
        <div ref={endRef} />
      </div>

      <footer className="sticky bottom-0 border-t border-line bg-surface px-4 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:static lg:bg-transparent lg:px-0 lg:pb-0">
        {showComposer ? (
          <form
            className="flex items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              void send();
            }}
          >
            <label className="sr-only" htmlFor={`reply-${c.id}`}>
              Reply to {name}
            </label>
            <input
              id={`reply-${c.id}`}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="Type a message"
              autoComplete="off"
              className="type-body min-h-12 min-w-0 flex-1 rounded-md bg-subtle px-4 text-fg outline-none placeholder:text-fg-secondary focus:ring-2 focus:ring-accent"
            />
            <Button type="submit" loading={actions.send.isPending} disabled={!draft.trim()}>
              Send
            </Button>
          </form>
        ) : control.action === 'reply-myself' ? (
          <Button className="w-full" onClick={() => setComposing(true)}>
            Reply myself
          </Button>
        ) : control.action === 'take-over' ? (
          <Button variant="secondary" className="w-full" loading={actions.takeOver.isPending} onClick={() => void takeOver()}>
            Take over
          </Button>
        ) : (
          <p className="type-body-sm text-center text-fg-secondary">
            {c.state === 'PERSONAL' ? 'This chat is marked personal. The AI stays out of it.' : 'This customer has opted out of messages.'}
          </p>
        )}
      </footer>
    </div>
  );
}

/** Desktop right column: Figma "Venddly Web · Inbox" customer and orders panel. */
export function CustomerPanel({ id }: { id: string }) {
  const { data } = useConversation(id);
  if (!data) return null;
  const { customer, cart, latestOrder } = data.conversation;
  const orders = latestOrder ? [latestOrder] : [];
  const cartTotal = cart?.items.reduce((sum, i) => sum + i.unitPriceKobo * i.quantity, 0) ?? 0;
  return (
    <div className="flex flex-col gap-4">
      <section className="flex flex-col gap-2">
        <h2 className="type-subtitle">Customer</h2>
        <p className="type-body-sm">{customer.name ?? 'Customer'}</p>
        {customer.phoneNumber && <p className="type-body-sm text-fg-secondary">{formatPhone(customer.phoneNumber)}</p>}
      </section>
      {cart && cart.items.length > 0 && (
        <section className="flex flex-col gap-2 border-t border-line pt-4">
          <h2 className="type-subtitle">Cart</h2>
          {cart.items.map((i) => (
            <p key={i.id} className="type-body-sm flex justify-between gap-2">
              <span className="truncate">
                {i.productName}
                {i.variantLabel ? `, ${i.variantLabel}` : ''} x{i.quantity}
              </span>
            </p>
          ))}
          <p className="type-label flex justify-between">
            <span>Total</span> <span>{formatNairaFromKobo(cartTotal)}</span>
          </p>
        </section>
      )}
      <section className="flex flex-col gap-2 border-t border-line pt-4">
        <h2 className="type-subtitle">Latest order</h2>
        {orders.length === 0 ? (
          <p className="type-body-sm text-fg-secondary">No orders yet.</p>
        ) : (
          orders.map((o) => (
            <Link key={o.id} to={`/app/orders/${o.id}`} className="type-body-sm flex justify-between gap-2 hover:underline">
              <span className="text-fg-secondary">#{o.orderNumber}</span>
              <span>{formatNairaFromKobo(o.totalKobo)}</span>
            </Link>
          ))
        )}
      </section>
      <div className="border-t border-line pt-4">
        <Link to={`/app/inbox/${id}/options`} className={cn(buttonClass({ variant: 'ghost' }), 'w-full')}>
          Mark as personal
        </Link>
      </div>
    </div>
  );
}

/** +2348030000000 to +234 803 000 0000. */
export function formatPhone(p: string): string {
  const m = p.match(/^\+?234(\d{3})(\d{3})(\d{4})$/);
  return m ? `+234 ${m[1]} ${m[2]} ${m[3]}` : p;
}

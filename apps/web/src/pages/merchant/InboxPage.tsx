import { useQuery } from '@tanstack/react-query';
import { formatNairaFromKobo } from '@venddly/shared';
import { AlertCircle, ArrowLeft, Bot, ChevronLeft, ChevronRight, Loader2, MessageCircle, MessageSquare, MoreVertical, RefreshCw, Send, Sparkles, User, WifiOff } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router';
import { api } from '../../api';
import { getStatusStrip, queryKeys } from '../../api/endpoints';
import type { ConversationDetail } from '../../api/inbox';
import type { BadgeTone } from '../../components/ui/Badge';
import { formatPhone } from '../../features/inbox/ConversationThread';
import { INBOX_FILTERS, chatControl, conversationBadge, customerName, previewText, senderView } from '../../features/inbox/inboxModel';
import { useConversation, useConversations, useInboxActions, useInboxSocket } from '../../features/inbox/useInboxData';
import { useActiveStore } from '../../state/StoreContext';

/** VendorMind status colours for Venddly's badge tones. */
const TONE: Record<BadgeTone, { bg: string; color: string }> = {
  warning: { bg: 'rgba(245,158,11,0.12)', color: '#f59e0b' },
  success: { bg: 'rgba(22,163,74,0.1)', color: '#16a34a' },
  danger: { bg: 'rgba(239,68,68,0.1)', color: '#ef4444' },
  accent: { bg: 'rgba(99,102,241,0.12)', color: '#818CF8' },
  info: { bg: 'rgba(59,130,246,0.12)', color: '#60A5FA' },
  neutral: { bg: 'var(--surface-raised)', color: 'var(--text-3)' },
};

function getAvatar(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0]![0]! + words[words.length - 1]![0]!).toUpperCase();
  if (words.length === 1 && /[a-z]/i.test(words[0]!)) return words[0]!.slice(0, 2).toUpperCase();
  return '#';
}

function fmtTime(ts: string | number): string {
  return new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Inbox "/app/inbox": VendorMind's Conversations.tsx (list panel, chat, summary panel), wired to
 * Venddly's inbox: filters and search on the API, route-based selection, take over and resume,
 * live updates over the WebSocket.
 */
export function InboxPage() {
  const { conversationId } = useParams();
  const { search } = useLocation();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { store } = useActiveStore();
  useInboxSocket();
  const { data: strip } = useQuery({ queryKey: queryKeys.statusStrip(store.id), queryFn: () => getStatusStrip(api, store.id) });
  const whatsappDown = strip?.whatsappStatus === 'DISCONNECTED' || strip?.whatsappStatus === 'LOGGED_OUT';

  const filterId = params.get('filter') ?? 'all';
  const filter = INBOX_FILTERS.find((f) => f.id === filterId) ?? INBOX_FILTERS[0];
  const [convSearch, setConvSearch] = useState(() => params.get('q') ?? '');
  const list = useConversations(filter.api, convSearch.trim());
  const conversations = list.data?.items ?? [];
  const [summaryOpen, setSummaryOpen] = useState(true);
  const qs = filter.id === 'all' ? '' : `?filter=${filter.id}`;

  return (
    <div className="conv-page">
      {/* ── Header ── */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '1.1rem 1.5rem', background: 'var(--surface)', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
        {conversationId && (
          <Link className="conv-back-btn btn-ghost" to={`/app/inbox${search}`} style={{ marginRight: '0.75rem', padding: '0.4rem 0.6rem', display: 'none', alignItems: 'center', gap: '0.3rem', fontSize: '0.82rem', textDecoration: 'none' }}>
            <ArrowLeft size={15} /> Back
          </Link>
        )}
        <div style={{ flex: 1 }}>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 800, margin: 0 }}>Live Conversations</h1>
          <p style={{ fontSize: '0.76rem', color: 'var(--text-3)', margin: '0.15rem 0 0' }}>
            {whatsappDown ? 'WhatsApp is disconnected. Reconnect to see and answer new chats.' : `Last updated ${list.dataUpdatedAt ? fmtTime(list.dataUpdatedAt) : '...'}`}
          </p>
        </div>
        <button className="btn-ghost" onClick={() => void list.refetch()} disabled={list.isFetching} style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.8rem' }}>
          <RefreshCw size={13} style={{ animation: list.isFetching ? 'spin-slow 1s linear infinite' : 'none' }} />
          Refresh
        </button>
      </div>

      {whatsappDown && !conversationId && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 1.5rem', background: 'rgba(245,158,11,0.08)', borderBottom: '1px solid rgba(245,158,11,0.2)', flexShrink: 0 }}>
          <WifiOff size={15} color="#d97706" />
          <span style={{ flex: 1, fontSize: '0.8rem', color: 'var(--text-2)' }}>Venddly can't receive or reply to new chats until you link WhatsApp again.</span>
          <Link className="btn-primary" to="/app/settings/whatsapp" style={{ padding: '0.35rem 0.8rem', fontSize: '0.75rem', textDecoration: 'none' }}>
            Reconnect
          </Link>
        </div>
      )}

      {/* ── Panel split ── */}
      <div className="conv-split">
        {/* ── Left: conversation list ── */}
        <div
          className={`conv-list-panel${conversationId ? ' conv-mobile-hidden' : ''}`}
          style={{ width: 300, background: 'var(--surface)', borderRight: '1px solid var(--border)', display: 'flex', flexDirection: 'column', overflow: 'hidden', flexShrink: 0 }}
        >
          {/* Search + filter */}
          <div style={{ padding: '0.75rem', borderBottom: '1px solid var(--border)', flexShrink: 0 }}>
            <div style={{ position: 'relative', marginBottom: '0.5rem' }}>
              <MessageCircle size={13} style={{ position: 'absolute', left: '0.7rem', top: '50%', transform: 'translateY(-50%)', color: 'var(--text-3)' }} />
              <input
                className="input"
                type="search"
                aria-label="Search conversations"
                value={convSearch}
                onChange={(e) => setConvSearch(e.target.value)}
                placeholder="Search conversations…"
                style={{ fontSize: '0.8rem', padding: '0.48rem 0.75rem 0.48rem 2.1rem', width: '100%', boxSizing: 'border-box' }}
              />
            </div>
            <div style={{ display: 'flex', gap: '0.3rem', flexWrap: 'wrap' }} role="group" aria-label="Filter chats">
              {INBOX_FILTERS.map((f) => {
                const on = f.id === filter.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => setParams(f.id === 'all' ? {} : { filter: f.id }, { replace: true })}
                    style={{
                      padding: '0.22rem 0.6rem', borderRadius: 20, fontSize: '0.72rem', fontWeight: 700, cursor: 'pointer',
                      border: '1px solid', borderColor: on ? 'var(--brand)' : 'var(--border)',
                      background: on ? 'rgba(99,102,241,0.1)' : 'transparent', color: on ? 'var(--brand-hover)' : 'var(--text-3)',
                      transition: 'all 0.12s',
                    }}
                  >
                    {f.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* List */}
          <div style={{ flex: 1, overflowY: 'auto' }}>
            {list.isPending ? (
              <div style={{ padding: '1rem', display: 'grid', gap: '0.6rem' }} aria-busy>
                {Array.from({ length: 4 }).map((_, i) => <div key={i} className="skeleton" style={{ height: 68, borderRadius: 10 }} />)}
              </div>
            ) : list.isError ? (
              <div className="empty-state" style={{ padding: '3rem 1.5rem' }}>
                <p style={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--text-2)', margin: '0 0 0.5rem' }}>We could not load your chats.</p>
                <button className="btn-secondary btn-sm" onClick={() => void list.refetch()}>Try again</button>
              </div>
            ) : conversations.length === 0 ? (
              <div className="empty-state" style={{ padding: '3rem 1.5rem' }}>
                <div className="empty-state-icon"><MessageSquare size={18} color="var(--text-3)" /></div>
                <p style={{ fontWeight: 700, fontSize: '0.84rem', color: 'var(--text-2)', margin: '0 0 0.2rem' }}>No conversations</p>
                <p style={{ fontSize: '0.74rem', color: 'var(--text-3)', margin: 0 }}>
                  {convSearch || filter.id !== 'all' ? 'No matches for this filter.' : 'When customers message your WhatsApp, their chats appear here.'}
                </p>
              </div>
            ) : (
              conversations.map((c) => {
                const isSelected = conversationId === c.id;
                const badge = conversationBadge(c);
                const tone = TONE[badge.tone];
                const name = customerName(c);
                return (
                  <button
                    type="button"
                    key={c.id}
                    className={`conv-row${isSelected ? ' selected' : ''}`}
                    onClick={() => navigate(`/app/inbox/${c.id}${qs}`)}
                    aria-current={isSelected ? 'true' : undefined}
                  >
                    <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.6rem' }}>
                      <div style={{ width: 36, height: 36, borderRadius: '50%', flexShrink: 0, background: tone.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.72rem', fontWeight: 800, color: tone.color, letterSpacing: '0.02em' }}>
                        {getAvatar(name)}
                      </div>
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.05rem' }}>
                          <span style={{ fontWeight: 700, fontSize: '0.82rem', color: 'var(--text)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</span>
                          <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-3)', flexShrink: 0, marginLeft: '0.5rem' }}>{fmtTime(c.lastMessageAt)}</span>
                        </div>
                        {c.customer.phoneNumber && c.customer.name && (
                          <p style={{ margin: '0 0 0.18rem', fontSize: '0.7rem', color: 'var(--text-3)', fontFamily: 'var(--font-mono)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                            {formatPhone(c.customer.phoneNumber)}
                          </p>
                        )}
                        <p style={{ margin: '0 0 0.28rem', fontSize: '0.75rem', color: 'var(--text-2)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{previewText(c)}</p>
                        <span style={{ display: 'inline-block', background: tone.bg, color: tone.color, fontSize: '0.68rem', fontWeight: 700, padding: '1px 7px', borderRadius: 20 }}>{badge.label}</span>
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>

        {/* ── Right: chat detail ── */}
        <div className={`conv-chat-panel${conversationId ? '' : ' conv-mobile-hidden'}`} style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
          {!conversationId ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-3)', padding: '2rem', gap: '0.75rem' }}>
              <MessageSquare size={40} style={{ strokeWidth: 1.2 }} />
              <p style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, color: 'var(--text-2)' }}>Select a conversation</p>
              <p style={{ margin: 0, fontSize: '0.78rem', textAlign: 'center', maxWidth: 260 }}>Pick any customer on the left to follow their chat or reply.</p>
            </div>
          ) : (
            <ChatDetail key={conversationId} id={conversationId} summaryOpen={summaryOpen} onToggleSummary={() => setSummaryOpen((o) => !o)} />
          )}
        </div>
      </div>
    </div>
  );
}

function ChatDetail({ id, summaryOpen, onToggleSummary }: { id: string; summaryOpen: boolean; onToggleSummary: () => void }) {
  const { data, isPending, isError, refetch } = useConversation(id);
  if (isPending) {
    return (
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={24} color="var(--brand)" style={{ animation: 'spin-slow 1s linear infinite' }} />
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.75rem', color: 'var(--text-3)' }}>
        <AlertCircle size={22} />
        <p style={{ margin: 0, fontSize: '0.84rem', fontWeight: 600 }}>We could not open this chat.</p>
        <button className="btn-secondary btn-sm" onClick={() => void refetch()}>Try again</button>
      </div>
    );
  }
  return <Chat detail={data} summaryOpen={summaryOpen} onToggleSummary={onToggleSummary} />;
}

function Chat({ detail, summaryOpen, onToggleSummary }: { detail: ConversationDetail; summaryOpen: boolean; onToggleSummary: () => void }) {
  const c = detail.conversation;
  const name = customerName(c);
  const control = chatControl(c, name);
  const actions = useInboxActions(c.id);
  const [typedMessage, setTypedMessage] = useState('');
  const [error, setError] = useState<string>();
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const tone = TONE[control.badge.tone];
  const humanHasIt = c.state === 'HANDOFF' || c.state === 'PAUSED';
  const canCompose = control.action === 'compose' || control.action === 'reply-myself';
  const toggling = actions.takeOver.isPending || actions.resume.isPending;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [detail.messages.length]);

  const run = async (fn: () => Promise<unknown>) => {
    setError(undefined);
    try {
      await fn();
    } catch {
      setError('That did not go through. Check your connection and try again.');
    }
  };
  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    const text = typedMessage.trim();
    if (!text) return;
    void run(async () => {
      await actions.send.mutateAsync(text);
      setTypedMessage('');
    });
  };
  const toggleHandoff = () => void run(() => (humanHasIt ? actions.resume.mutateAsync() : actions.takeOver.mutateAsync()));

  const cart = c.cart;
  const cartTotal = cart?.items.reduce((sum, i) => sum + i.unitPriceKobo * i.quantity, 0) ?? 0;

  return (
    <div style={{ flex: 1, display: 'flex', overflow: 'hidden' }}>
      {/* Chat column */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', minWidth: 0 }}>
        {/* Chat header */}
        <div style={{ padding: '0.9rem 1.25rem', background: 'var(--surface)', borderBottom: '1px solid var(--border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0, gap: '0.75rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', minWidth: 0 }}>
            <div style={{ width: 38, height: 38, borderRadius: '50%', flexShrink: 0, background: tone.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.75rem', fontWeight: 800, color: tone.color }}>
              {getAvatar(name)}
            </div>
            <div style={{ minWidth: 0 }}>
              <h2 style={{ margin: 0, fontSize: '0.92rem', fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{name}</h2>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginTop: '0.1rem' }}>
                {c.customer.phoneNumber && (
                  <>
                    <span className="mono conv-phone" style={{ fontSize: '0.7rem', color: 'var(--text-3)' }}>{formatPhone(c.customer.phoneNumber)}</span>
                    <span className="conv-phone" style={{ color: 'var(--border)', fontSize: '0.65rem' }}>·</span>
                  </>
                )}
                <div style={{ width: 6, height: 6, borderRadius: '50%', background: tone.color, flexShrink: 0 }} />
                <span style={{ fontSize: '0.72rem', color: 'var(--text-3)', whiteSpace: 'nowrap' }}>{control.badge.label}</span>
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexShrink: 0 }}>
            <button className="btn-ghost conv-summary-toggle" onClick={onToggleSummary} style={{ padding: '0.4rem', display: 'flex', alignItems: 'center' }} aria-label={summaryOpen ? 'Hide details' : 'Show details'}>
              {summaryOpen ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
            </button>
            {control.action !== 'none' && (
              <button
                onClick={toggleHandoff}
                disabled={toggling}
                className="conv-handoff-btn"
                style={{
                  background: humanHasIt ? 'rgba(22,163,74,0.12)' : 'rgba(245,158,11,0.12)',
                  color: humanHasIt ? '#16a34a' : '#f59e0b',
                  borderColor: humanHasIt ? 'rgba(22,163,74,0.25)' : 'rgba(245,158,11,0.25)',
                }}
              >
                {toggling ? <Loader2 size={13} style={{ animation: 'spin-slow 1s linear infinite' }} /> : humanHasIt ? <Bot size={14} /> : <User size={14} />}
                {humanHasIt ? 'Resume AI' : 'Take over'}
              </button>
            )}
            <Link to={`/app/inbox/${c.id}/options`} className="btn-ghost" style={{ padding: '0.4rem', display: 'flex', alignItems: 'center' }} aria-label="Chat options">
              <MoreVertical size={16} />
            </Link>
          </div>
        </div>

        {/* Messages feed */}
        <div className="conv-feed" aria-live="polite">
          {control.banner && (
            <div style={{ padding: '0.7rem 0.85rem', background: 'rgba(245,158,11,0.08)', border: '1px solid rgba(245,158,11,0.2)', borderRadius: 8, fontSize: '0.8rem' }}>
              <p style={{ margin: 0, fontWeight: 700 }}>{control.banner.title}</p>
              <p style={{ margin: '0.15rem 0 0', color: 'var(--text-2)' }}>{control.banner.body}</p>
            </div>
          )}
          {error && (
            <div style={{ padding: '0.7rem 0.85rem', background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: 8, fontSize: '0.8rem', color: '#ef4444', fontWeight: 600 }}>{error}</div>
          )}
          {detail.messages.length === 0 ? (
            <div style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', color: 'var(--text-3)', gap: '0.5rem' }}>
              <AlertCircle size={22} />
              <p style={{ margin: 0, fontSize: '0.8rem' }}>No messages recorded yet</p>
            </div>
          ) : (
            detail.messages.map((m) => {
              const v = senderView(m.sender);
              if (v.bubble === 'system') {
                return (
                  <p key={m.id} style={{ alignSelf: 'center', margin: 0, fontSize: '0.7rem', color: 'var(--text-3)', background: 'var(--surface-raised)', padding: '0.2rem 0.7rem', borderRadius: 20 }}>
                    {m.content}
                  </p>
                );
              }
              const isUser = v.bubble === 'buyer';
              const isMerchant = v.bubble === 'merchant';
              return (
                <div key={m.id} style={{ display: 'flex', justifyContent: isUser ? 'flex-start' : 'flex-end' }}>
                  <div className={`conv-bubble ${isUser ? 'from-user' : isMerchant ? 'from-merchant' : 'from-ai'}`}>
                    {!isUser && <div style={{ fontSize: '0.66rem', fontWeight: 700, color: isMerchant ? '#818CF8' : '#16a34a', marginBottom: '0.15rem' }}>{isMerchant ? 'You' : 'AI'}</div>}
                    {m.content}
                    <div style={{ fontSize: '0.68rem', color: 'var(--text-3)', marginTop: '0.25rem', textAlign: 'right', display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '0.25rem' }}>
                      {fmtTime(m.createdAt)}
                      {!isUser && <span style={{ color: '#16a34a', letterSpacing: '-1px' }}>✓✓</span>}
                    </div>
                  </div>
                </div>
              );
            })
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Footer */}
        {canCompose ? (
          <form onSubmit={handleSendMessage} className="conv-footer">
            <input
              type="text"
              className="input"
              aria-label={`Reply to ${name}`}
              value={typedMessage}
              onChange={(e) => setTypedMessage(e.target.value)}
              placeholder="Type a reply…"
              autoComplete="off"
              disabled={actions.send.isPending}
              style={{ flex: 1, padding: '0.6rem 0.85rem', borderRadius: 8, fontSize: '0.84rem' }}
            />
            <button type="submit" className="btn-primary" disabled={actions.send.isPending || !typedMessage.trim()} style={{ padding: '0.6rem 1rem', display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.84rem', flexShrink: 0 }}>
              {actions.send.isPending ? <Loader2 size={14} style={{ animation: 'spin-slow 1s linear infinite' }} /> : <Send size={14} />}
              Send
            </button>
          </form>
        ) : control.action === 'take-over' ? (
          <div className="conv-footer">
            <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '0.5rem', color: 'var(--text-3)', fontSize: '0.78rem' }}>
              <Bot size={14} color="#16a34a" />
              <span>AI is managing this chat</span>
            </div>
            <button onClick={toggleHandoff} disabled={toggling} className="conv-handoff-btn" style={{ background: 'rgba(245,158,11,0.1)', color: '#f59e0b', borderColor: 'rgba(245,158,11,0.3)' }}>
              <User size={13} />
              Take over to reply
            </button>
          </div>
        ) : (
          <div className="conv-footer" style={{ justifyContent: 'center', fontSize: '0.78rem', color: 'var(--text-3)' }}>
            {c.state === 'PERSONAL' ? 'This chat is marked personal. The AI stays out of it.' : 'This customer has opted out of messages.'}
          </div>
        )}
      </div>

      {/* Summary sidebar */}
      {summaryOpen && (
        <div className="conv-summary-panel" style={{ width: 240, background: 'var(--surface)', borderLeft: '1px solid var(--border)', padding: '1.1rem', overflowY: 'auto', display: 'flex', flexDirection: 'column', gap: '1.1rem', flexShrink: 0 }}>
          {c.handoffReason && (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.5rem' }}>
                <Sparkles size={13} color="#16a34a" />
                <h3 className="conv-panel-label" style={{ margin: 0 }}>Why the AI handed over</h3>
              </div>
              <div style={{ background: 'rgba(22,163,74,0.04)', border: '1px solid rgba(22,163,74,0.12)', borderRadius: 8, padding: '0.7rem', fontSize: '0.76rem', color: 'var(--text-2)', lineHeight: 1.65 }}>{c.handoffReason}</div>
            </div>
          )}
          <div>
            <h3 className="conv-panel-label">Chat info</h3>
            <div style={{ display: 'grid', gap: '0.45rem', fontSize: '0.76rem' }}>
              {(
                [
                  ['Status', control.badge.label, tone.color],
                  ...(c.customer.phoneNumber ? [['Phone', formatPhone(c.customer.phoneNumber), 'var(--text)']] : []),
                  ['Messages', String(detail.messages.length), 'var(--text)'],
                ] as [string, string, string][]
              ).map(([label, value, color]) => (
                <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', paddingBottom: '0.35rem', borderBottom: '1px solid var(--border-subtle)' }}>
                  <span style={{ color: 'var(--text-3)' }}>{label}</span>
                  <span style={{ fontWeight: 700, color, fontFamily: label === 'Phone' ? 'var(--font-mono)' : undefined, fontSize: label === 'Phone' ? '0.7rem' : undefined, textAlign: 'right' }}>{value}</span>
                </div>
              ))}
            </div>
          </div>
          {cart && cart.items.length > 0 && (
            <div>
              <h3 className="conv-panel-label">Cart</h3>
              <div style={{ display: 'grid', gap: '0.45rem', fontSize: '0.76rem' }}>
                {cart.items.map((i) => (
                  <div key={i.id} style={{ display: 'flex', justifyContent: 'space-between', gap: '0.5rem', color: 'var(--text-2)' }}>
                    <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {i.productName}
                      {i.variantLabel ? `, ${i.variantLabel}` : ''}
                    </span>
                    <span className="mono">x{i.quantity}</span>
                  </div>
                ))}
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 700, paddingTop: '0.35rem', borderTop: '1px solid var(--border-subtle)' }}>
                  <span>Total</span>
                  <span className="mono">{formatNairaFromKobo(cartTotal)}</span>
                </div>
              </div>
            </div>
          )}
          <div>
            <h3 className="conv-panel-label">Latest order</h3>
            {c.latestOrder ? (
              <Link to={`/app/orders/${c.latestOrder.id}`} style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.76rem', textDecoration: 'none', color: 'var(--text)' }}>
                <span style={{ color: 'var(--text-3)' }}>#{c.latestOrder.orderNumber}</span>
                <span className="mono" style={{ fontWeight: 700 }}>{formatNairaFromKobo(c.latestOrder.totalKobo)}</span>
              </Link>
            ) : (
              <p style={{ margin: 0, fontSize: '0.76rem', color: 'var(--text-3)' }}>No orders yet.</p>
            )}
          </div>
          <Link to={`/app/inbox/${c.id}/options`} className="btn-ghost btn-sm" style={{ justifyContent: 'center', textDecoration: 'none' }}>
            Mark as personal
          </Link>
        </div>
      )}
    </div>
  );
}

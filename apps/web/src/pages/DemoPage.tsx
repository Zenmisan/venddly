import { formatNairaFromKobo } from '@venddly/shared';
import { Banknote, Bell, Check, CreditCard, Home, Inbox, Landmark, Package, Pause, Play, RotateCcw, ShoppingBag, Smartphone, Truck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Logo } from '../components/brand/Logo';
import markUrl from '../assets/logo-mark.webp';
import { appear, DEMO_LENGTH, STORE, stateAt, type DemoState, type Msg } from '../features/demo/demoTimeline';
import { useDemoClock } from '../features/demo/useDemoClock';
import { cn } from '../lib/cn';

/**
 * Product demo "/demo": one sale at a demo store, from first message to payout.
 * Left: the customer's WhatsApp. Right: the Venddly merchant app. Drawn at 1920x1080 and scaled.
 * `?record` lets scripts/record-demo.ts step it frame by frame into an MP4.
 */
const W = 1920;
const H = 1080;
const naira = (n: number) => formatNairaFromKobo(n * 100);
const fade = (t: number, at: number, dur?: number): CSSProperties => {
  const a = appear(t, at, dur);
  return { opacity: a, transform: `translateY(${(1 - a) * 16}px)` };
};

function useScale() {
  const get = () => Math.min(window.innerWidth / W, window.innerHeight / H);
  const [s, setS] = useState(get);
  useEffect(() => {
    const on = () => setS(get());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return s;
}

export function DemoPage() {
  const { t, recording, paused, togglePause, restart } = useDemoClock();
  const scale = useScale();
  const s = stateAt(t);
  return (
    <div className="flex h-dvh w-screen items-center justify-center overflow-hidden bg-canvas">
      <div className="relative shrink-0 overflow-hidden bg-canvas text-fg" style={{ width: W, height: H, transform: `scale(${scale})`, fontFamily: 'var(--font-display)' }}>
        <div className="absolute inset-x-0 top-0 flex items-center justify-between px-16 py-10">
          <Logo />
          <span className="rounded-full border border-line bg-surface px-5 py-2 text-[18px] text-fg-secondary">Demo store · sample data</span>
        </div>

        <div className="absolute left-[150px] top-[150px]">
          <BuyerPhone s={s} />
        </div>
        <div className="absolute left-[640px] top-[150px]">
          <MerchantApp s={s} />
        </div>

        {s.caption && (
          <p key={s.caption} className="absolute inset-x-0 bottom-[52px] text-center text-[34px] font-semibold tracking-tight" style={fade(t, captionStart(t))}>
            {s.caption}
          </p>
        )}

        <Overlay show={s.scene === 'intro'} t={t} at={0} until={3_500}>
          <p className="text-[24px] text-link">One sale on Venddly, start to finish</p>
          <h1 className="max-w-[1200px] text-center text-[76px] font-semibold leading-[1.05] tracking-tight">Your AI sells on your own WhatsApp. You stay in control.</h1>
        </Overlay>
        <Overlay show={s.scene === 'outro'} t={t} at={55_800} until={DEMO_LENGTH + 10_000}>
          <Logo />
          <h2 className="max-w-[1200px] text-center text-[68px] font-semibold leading-[1.05] tracking-tight">An AI sales assistant on your own WhatsApp number</h2>
          <span className="rounded-xl bg-accent px-10 py-5 text-[30px] font-semibold text-fg-inverse">Create your store</span>
          <span className="text-[20px] text-fg-secondary">Demo store and sample data. Not a real customer.</span>
        </Overlay>

        <div className="absolute inset-x-16 bottom-6 h-1 rounded-full bg-subtle">
          <div className="h-full rounded-full bg-accent" style={{ width: `${(Math.min(t, DEMO_LENGTH) / DEMO_LENGTH) * 100}%` }} />
        </div>
      </div>
      {!recording && (
        <div className="fixed bottom-4 right-4 flex gap-2">
          <button type="button" onClick={togglePause} aria-label={paused ? 'Play' : 'Pause'} className="flex size-11 items-center justify-center rounded-full border border-line bg-surface">
            {paused ? <Play className="size-5" strokeWidth={1.5} /> : <Pause className="size-5" strokeWidth={1.5} />}
          </button>
          <button type="button" onClick={restart} aria-label="Restart" className="flex size-11 items-center justify-center rounded-full border border-line bg-surface">
            <RotateCcw className="size-5" strokeWidth={1.5} />
          </button>
        </div>
      )}
    </div>
  );
}

const CAPTION_STARTS = [3_500, 11_000, 19_000, 29_000, 41_000, 50_000];
const captionStart = (t: number) => CAPTION_STARTS.filter((a) => a <= t).at(-1) ?? 0;

function Overlay({ show, t, at, until, children }: { show: boolean; t: number; at: number; until: number; children: ReactNode }) {
  if (!show) return null;
  const opacity = Math.min(appear(t, at, 500), 1 - appear(t, until - 500, 500));
  return (
    <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-8 bg-canvas" style={{ opacity: at === 0 ? 1 - appear(t, until - 500, 500) : opacity }}>
      {children}
    </div>
  );
}

/* ---------- Customer's phone ---------- */

export function BuyerPhone({ s }: { s: DemoState }) {
  return (
    <div className="flex h-[800px] w-[420px] flex-col overflow-hidden rounded-[44px] border-[10px] border-fg/90 bg-canvas shadow-xl">
      <div className="flex items-center gap-1 px-6 pt-3 text-[14px] text-fg-secondary">
        <Smartphone className="size-4" strokeWidth={1.5} aria-hidden /> Chioma's phone
      </div>
      {s.phone === 'chat' && <BuyerChat s={s} />}
      {s.phone === 'checkout' && <Checkout s={s} />}
      {s.phone === 'paid' && <Paid s={s} />}
      {s.phone === 'tracking' && <Tracking s={s} />}
    </div>
  );
}

function BuyerChat({ s }: { s: DemoState }) {
  return (
    <>
      <div className="flex items-center gap-3 bg-accent px-5 py-4 text-fg-inverse">
        <span className="flex size-11 items-center justify-center rounded-full bg-fg-inverse/20 text-[20px] font-semibold">M</span>
        <span className="flex flex-col">
          <span className="text-[19px] font-semibold">{STORE.name}</span>
          <span className="text-[14px] opacity-80">{s.typing ? 'typing…' : 'WhatsApp'}</span>
        </span>
      </div>
      <div className="flex flex-1 flex-col justify-end gap-3 overflow-hidden p-4">
        {s.messages.map((m) => (
          <BuyerBubble key={m.id} m={m} t={s.t} />
        ))}
        {s.typing && <Dots t={s.t} className="self-start bg-surface" />}
      </div>
    </>
  );
}

/** The customer cannot tell the AI from the owner: both are the store. */
function BuyerBubble({ m, t }: { m: Msg; t: number }) {
  const mine = m.from === 'buyer';
  return (
    <div className={cn('flex max-w-[310px] flex-col gap-2 rounded-2xl px-4 py-3 text-[17px] leading-snug shadow-sm', mine ? 'self-end bg-accent-subtle' : 'self-start bg-surface')} style={fade(t, m.at)}>
      {m.kind === 'product' && (
        <span className="flex items-center gap-3 rounded-xl bg-subtle p-3">
          <span className="flex size-14 items-center justify-center rounded-lg bg-accent-subtle text-link">
            <ShoppingBag className="size-7" strokeWidth={1.5} aria-hidden />
          </span>
          <span className="flex flex-col">
            <span className="font-semibold">Ankara bag</span>
            <span className="text-fg-secondary">{naira(18_500)} · Red, Blue</span>
          </span>
        </span>
      )}
      <span className="whitespace-pre-wrap">{m.text}</span>
      {m.kind === 'paylink' && <span className="rounded-lg bg-accent py-2 text-center font-semibold text-fg-inverse">Pay {naira(37_500)} securely</span>}
      {m.kind === 'track' && <span className="rounded-lg border border-accent py-2 text-center font-semibold text-link">Track order #{STORE.order}</span>}
    </div>
  );
}

function Dots({ t, className }: { t: number; className?: string }) {
  return (
    <span className={cn('flex gap-1.5 rounded-2xl px-4 py-4 shadow-sm', className)} aria-label="Typing">
      {[0, 1, 2].map((i) => (
        <span key={i} className="size-2.5 rounded-full bg-fg-secondary" style={{ opacity: 0.35 + 0.65 * Math.abs(Math.sin((t / 260) + i * 0.9)) }} />
      ))}
    </span>
  );
}

function Checkout({ s }: { s: DemoState }) {
  const processing = s.checkoutPressed;
  return (
    <div className="flex flex-1 flex-col gap-5 bg-surface p-6" style={fade(s.t, 32_000)}>
      <span className="text-[15px] text-fg-secondary">Secure checkout · Paystack</span>
      <div className="flex flex-col gap-1">
        <span className="text-[17px] text-fg-secondary">{STORE.name}</span>
        <span className="text-[44px] font-semibold tabular-nums">{naira(37_500)}</span>
        <span className="text-[15px] text-fg-secondary">Order #{STORE.order} · 2 × Ankara bag (Red) + delivery</span>
      </div>
      {[
        [CreditCard, 'Card', true],
        [Landmark, 'Bank transfer', false],
        [Smartphone, 'USSD', false],
      ].map(([Icon, label, on]) => {
        const I = Icon as LucideIcon;
        return (
          <span key={label as string} className={cn('flex items-center gap-3 rounded-xl border px-4 py-4 text-[18px]', on ? 'border-accent bg-accent-subtle' : 'border-line')}>
            <I className="size-5" strokeWidth={1.5} aria-hidden /> {label as string}
          </span>
        );
      })}
      <div className="flex-1" />
      <span className={cn('rounded-xl py-4 text-center text-[20px] font-semibold text-fg-inverse', processing ? 'bg-accent/70' : 'bg-accent')}>
        {processing ? 'Processing…' : `Pay ${naira(37_500)}`}
      </span>
    </div>
  );
}

function Paid({ s }: { s: DemoState }) {
  return (
    <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-surface p-8 text-center" style={fade(s.t, 36_500)}>
      <span className="flex size-20 items-center justify-center rounded-full bg-accent text-fg-inverse">
        <Check className="size-10" strokeWidth={2} aria-hidden />
      </span>
      <span className="text-[28px] font-semibold">Payment successful</span>
      <span className="text-[18px] text-fg-secondary">
        {naira(37_500)} paid to {STORE.name}. Taking you back to WhatsApp.
      </span>
    </div>
  );
}

function Tracking({ s }: { s: DemoState }) {
  const steps = [
    ['Paid', true],
    ['Out for delivery', true],
    ['Delivered', false],
  ] as const;
  return (
    <div className="flex flex-1 flex-col gap-6 bg-surface p-6" style={fade(s.t, 46_500)}>
      <span className="text-[15px] text-fg-secondary">Order tracking · no login needed</span>
      <div className="flex flex-col gap-1">
        <span className="text-[30px] font-semibold">Order #{STORE.order}</span>
        <span className="text-[17px] text-fg-secondary">{STORE.name} · Lekki delivery</span>
      </div>
      <ol className="flex flex-col gap-5">
        {steps.map(([label, done], i) => (
          <li key={label} className="flex items-center gap-4 text-[19px]">
            <span className={cn('flex size-9 items-center justify-center rounded-full', done ? 'bg-accent text-fg-inverse' : 'border-2 border-line text-fg-secondary')}>
              {done ? <Check className="size-5" strokeWidth={2} aria-hidden /> : i + 1}
            </span>
            <span className={done ? 'font-semibold' : 'text-fg-secondary'}>{label}</span>
          </li>
        ))}
      </ol>
      <div className="flex-1" />
      <span className="rounded-xl border border-line py-4 text-center text-[17px] text-fg-secondary">Download receipt</span>
    </div>
  );
}

/* ---------- Merchant app (VendorMind dashboard look, drawn at app size and zoomed for the 1920 canvas) ---------- */

const NAV: Array<[DemoState['merchant']['screen'] | 'home', string, LucideIcon]> = [
  ['home', 'Home', Home],
  ['inbox', 'Inbox', Inbox],
  ['order', 'Orders', Package],
  ['catalog', 'Catalog', ShoppingBag],
  ['money', 'Payouts', Banknote],
];
const ZOOM = 1.3;
const label = { fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-3)' } as const;

function MerchantApp({ s }: { s: DemoState }) {
  const m = s.merchant;
  const navActive = m.screen === 'chat' ? 'inbox' : m.screen;
  return (
    <div style={{ width: 1130, height: 800, borderRadius: 24, overflow: 'hidden', border: '1px solid var(--border)', boxShadow: 'var(--shadow-lg)' }}>
      <div style={{ zoom: ZOOM, width: 1130 / ZOOM, height: 800 / ZOOM, display: 'flex', position: 'relative', background: 'var(--bg)', fontFamily: 'var(--font-body)' }}>
        <aside className="sidebar" style={{ minHeight: 0, height: '100%', width: 190, position: 'relative' }}>
          <div className="sidebar-logo">
            <img src={markUrl} alt="" style={{ width: 30, height: 20, objectFit: 'contain' }} />
            <span className="sidebar-logo-text">Venddly</span>
          </div>
          <nav className="sidebar-nav">
            <span className="sidebar-section-label">Store</span>
            {NAV.map(([id, text, Icon]) => (
              <span key={id} className={cn('sidebar-link', navActive === id && 'active')}>
                <Icon size={15} aria-hidden />
                {text}
                {id === 'inbox' && m.handoff && <span style={{ marginLeft: 'auto', background: '#ef4444', color: '#fff', borderRadius: 999, fontSize: '0.65rem', fontWeight: 700, padding: '0 6px' }}>1</span>}
              </span>
            ))}
          </nav>
          <div className="sidebar-footer">
            <span className="sidebar-link" style={{ color: m.takenOver ? '#a5b4fc' : '#4ade80' }}>
              <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'currentColor' }} /> {m.takenOver ? 'You are replying' : 'AI live'}
            </span>
            <span className="sidebar-link" style={{ fontSize: '0.75rem' }}>{STORE.name}</span>
          </div>
        </aside>
        <main style={{ flex: 1, minWidth: 0, padding: '1.5rem 1.75rem', display: 'flex', flexDirection: 'column' }}>
          {m.screen === 'inbox' && <MInbox s={s} />}
          {m.screen === 'catalog' && <MCatalog s={s} />}
          {m.screen === 'chat' && <MChat s={s} />}
          {m.screen === 'order' && <MOrder s={s} />}
          {m.screen === 'money' && <MMoney s={s} />}
        </main>
        {s.toast && (
          <div className="card-raised" style={{ position: 'absolute', bottom: 18, right: 18, width: 310, display: 'flex', gap: '0.65rem', padding: '0.85rem 1rem', ...fade(s.t, s.toast.title.startsWith('New') ? 36_800 : 21_400) }}>
            <span style={{ width: 32, height: 32, borderRadius: 9, background: 'rgba(99,102,241,0.14)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Bell size={16} color="#818CF8" aria-hidden />
            </span>
            <span>
              <span style={{ display: 'block', fontWeight: 800, fontSize: '0.88rem' }}>{s.toast.title}</span>
              <span style={{ display: 'block', fontSize: '0.8rem', color: 'var(--text-2)', marginTop: 2 }}>{s.toast.body}</span>
            </span>
          </div>
        )}
      </div>
    </div>
  );
}

const Title = ({ children, sub }: { children: ReactNode; sub?: ReactNode }) => (
  <div style={{ marginBottom: '1.1rem' }}>
    <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, margin: 0 }}>{children}</h2>
    {sub && <p style={{ fontSize: '0.82rem', color: 'var(--text-3)', margin: '0.25rem 0 0' }}>{sub}</p>}
  </div>
);

const pill = (bg: string, color: string): CSSProperties => ({ background: bg, color });

function MInbox({ s }: { s: DemoState }) {
  const latest = s.messages.at(-1);
  const rows = [
    ...(latest ? [{ name: STORE.buyer, text: latest.text.split('\n')[0]!, when: 'Now', tag: s.typing ? 'AI is replying' : 'AI handled', fresh: true }] : []),
    { name: 'Tunde', text: 'Is the blue one still available?', when: '9:12', tag: 'AI handled', fresh: false },
    { name: 'Kemi', text: 'Thank you, I got it!', when: 'Yesterday', tag: 'AI handled', fresh: false },
  ];
  return (
    <>
      <Title sub="Every chat on your WhatsApp number. The AI answers, you watch.">Live Conversations</Title>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        {rows.map((r, i) => (
          <div key={r.name} style={{ display: 'flex', alignItems: 'center', gap: '0.85rem', padding: '0.9rem 1.1rem', borderTop: i ? '1px solid var(--border-subtle)' : 'none', ...(r.fresh ? { background: 'rgba(99,102,241,0.06)', ...fade(s.t, 4_500) } : {}) }}>
            <span className="vd-avatar" aria-hidden>{r.name[0]}</span>
            <span style={{ flex: 1, minWidth: 0 }}>
              <span style={{ display: 'block', fontWeight: 700, fontSize: '0.92rem' }}>{r.name}</span>
              <span style={{ display: 'block', fontSize: '0.82rem', color: 'var(--text-2)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.text}</span>
            </span>
            <span style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 4 }}>
              <span className="mono" style={{ fontSize: '0.7rem', color: 'var(--text-3)' }}>{r.when}</span>
              <span className="badge" style={r.fresh ? pill('rgba(22,163,74,0.12)', '#16a34a') : pill('var(--surface-raised)', 'var(--text-3)')}>{r.tag}</span>
            </span>
          </div>
        ))}
      </div>
    </>
  );
}

function MCatalog({ s }: { s: DemoState }) {
  const m = s.merchant;
  const rows = [
    { name: 'Ankara bag (Red)', price: 18_500, stock: m.stock, note: m.held ? `${m.held} held for ${STORE.buyer}'s cart` : null, focus: true },
    { name: 'Ankara bag (Blue)', price: 18_500, stock: 4, note: null, focus: false },
    { name: 'Ankara scarf', price: 6_000, stock: 2, note: 'Low stock', focus: false },
  ];
  return (
    <>
      <Title sub="The AI only sells what you have in stock.">Catalog</Title>
      <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
        <table className="data-table">
          <thead>
            <tr>
              <th>Product</th>
              <th>Price</th>
              <th />
              <th style={{ textAlign: 'right' }}>Stock</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.name} style={r.focus && m.held > 0 ? { background: 'rgba(99,102,241,0.08)' } : undefined}>
                <td>
                  <span style={{ display: 'flex', alignItems: 'center', gap: '0.6rem', fontWeight: 700 }}>
                    <span style={{ width: 30, height: 30, borderRadius: 8, background: 'rgba(99,102,241,0.12)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      <ShoppingBag size={15} color="#818CF8" aria-hidden />
                    </span>
                    {r.name}
                  </span>
                </td>
                <td className="mono">{naira(r.price)}</td>
                <td>
                  {r.note && (
                    <span className="badge" style={{ ...pill('rgba(245,158,11,0.12)', '#d97706'), ...(r.focus ? fade(s.t, 12_600) : {}) }}>
                      {r.note}
                    </span>
                  )}
                </td>
                <td className="mono" style={{ textAlign: 'right', fontWeight: 700 }}>{r.stock}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="card" style={{ marginTop: '1rem', padding: '0.85rem 1.1rem', display: 'flex', alignItems: 'center', gap: '0.6rem', fontSize: '0.88rem', ...fade(s.t, 13_200) }}>
        <Truck size={16} color="#818CF8" aria-hidden />
        Delivery zone matched: <strong>Lekki · {naira(2_000)}</strong>
      </div>
    </>
  );
}

function MChat({ s }: { s: DemoState }) {
  const m = s.merchant;
  const typed = 'For you, ₦37,500 with delivery.';
  const typing = s.typing === 'owner' ? typed.slice(0, Math.floor(typed.length * appear(s.t, 24_800, 2_000))) : '';
  const banner = (bg: string, border: string, color: string): CSSProperties => ({ display: 'flex', alignItems: 'center', gap: '0.85rem', padding: '0.8rem 1rem', marginBottom: '0.85rem', borderRadius: 12, background: bg, border: `1px solid ${border}`, color, fontSize: '0.88rem', fontWeight: 600 });
  return (
    <>
      <Title sub={`${STORE.buyer} · WhatsApp`}>Chat</Title>
      {m.handoff && !m.takenOver && (
        <div style={{ ...banner('rgba(245,158,11,0.1)', 'rgba(245,158,11,0.3)', '#d97706'), ...fade(s.t, 21_400) }}>
          <span style={{ flex: 1 }}>{STORE.buyer} asked for a discount. Your rule says discounts need you, so the AI is waiting.</span>
          <span className="btn-primary" style={{ opacity: m.takeOverPressed ? 0.7 : 1 }}>Take over</span>
        </div>
      )}
      {m.takenOver && (
        <div style={{ ...banner('rgba(99,102,241,0.1)', 'rgba(99,102,241,0.3)', '#818CF8'), ...fade(s.t, 23_600) }}>
          <span style={{ flex: 1 }}>You are replying. The AI is paused in this chat.</span>
          <span className="btn-secondary">Hand back to AI</span>
        </div>
      )}
      {!m.handoff && s.t >= 29_000 && <div style={{ ...banner('rgba(22,163,74,0.1)', 'rgba(22,163,74,0.3)', '#16a34a'), ...fade(s.t, 29_000) }}>Handed back. The AI sends the payment link at your price.</div>}
      <div className="card" style={{ flex: 1, minHeight: 0, padding: '1rem', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: '0.6rem', overflow: 'hidden' }}>
        {s.messages.slice(-4).map((msg) => {
          const buyer = msg.from === 'buyer';
          return (
            <div key={msg.id} className={cn('conv-bubble', buyer ? 'from-user' : msg.from === 'ai' ? 'from-ai' : 'from-merchant')} style={{ alignSelf: buyer ? 'flex-start' : 'flex-end', maxWidth: 380, padding: '0.6rem 0.8rem', fontSize: '0.84rem', whiteSpace: 'pre-wrap' }}>
              <span style={{ display: 'block', fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-3)', marginBottom: 2 }}>{msg.from === 'ai' ? `${STORE.ai} (AI)` : msg.from === 'owner' ? 'You' : STORE.buyer}</span>
              {msg.text}
            </div>
          );
        })}
        {s.typing === 'ai' && <Dots t={s.t} className="self-end bg-accent-subtle" />}
      </div>
      <div className="input" style={{ marginTop: '0.85rem', display: 'flex', alignItems: 'center', minHeight: 42 }}>
        {typing ? (
          <span>
            {typing}
            <span style={{ display: 'inline-block', width: 2, height: 16, background: 'var(--text)', marginLeft: 2, verticalAlign: 'middle' }} />
          </span>
        ) : (
          <span style={{ color: 'var(--text-3)' }}>{m.takenOver ? 'Type a reply' : 'Take over to reply'}</span>
        )}
      </div>
    </>
  );
}

function MOrder({ s }: { s: DemoState }) {
  const m = s.merchant;
  const out = m.orderStatus === 'OUT_FOR_DELIVERY';
  const row = { display: 'flex', justifyContent: 'space-between', padding: '0.7rem 1rem', borderBottom: '1px solid var(--border-subtle)', fontSize: '0.88rem' } as const;
  return (
    <>
      <Title sub={`${STORE.buyer} · Lekki · paid by Paystack`}>Order #{STORE.order}</Title>
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.3fr) minmax(0,1fr)', gap: '1rem', alignItems: 'start' }}>
        <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
          <p style={{ ...label, margin: 0, padding: '0.85rem 1rem 0.4rem' }}>Order items</p>
          <span style={row}><span>2 × Ankara bag (Red)</span><span className="mono">{naira(37_000)}</span></span>
          <span style={row}><span>Delivery to Lekki</span><span className="mono">{naira(2_000)}</span></span>
          <span style={{ ...row, color: 'var(--text-3)' }}><span>Discount (you approved)</span><span className="mono">−{naira(1_500)}</span></span>
          <span style={{ ...row, borderBottom: 'none', background: 'var(--surface-raised)', fontWeight: 800, fontSize: '1rem' }}><span>Total</span><span className="mono">{naira(37_500)}</span></span>
        </div>
        <div className="card-raised" style={{ padding: '1.1rem', display: 'flex', flexDirection: 'column', gap: '0.85rem', minHeight: 200 }}>
          <span className="badge" style={{ alignSelf: 'flex-start', ...(out ? pill('rgba(59,130,246,0.12)', '#3b82f6') : pill('rgba(22,163,74,0.12)', '#16a34a')) }}>{out ? 'Out for delivery' : 'Paid via Paystack'}</span>
          <span style={{ fontSize: '0.86rem', color: 'var(--text-2)', lineHeight: 1.55 }}>{out ? `${STORE.buyer} got a WhatsApp update with a tracking link.` : 'Stock updated. Pack the order, then mark it out for delivery.'}</span>
          <div style={{ flex: 1 }} />
          {!out ? (
            <span className="btn-primary" style={{ justifyContent: 'center', opacity: m.deliveryPressed ? 0.7 : 1 }}>Mark out for delivery</span>
          ) : (
            <span className="btn-secondary" style={{ justifyContent: 'center', ...fade(s.t, 43_500) }}>Mark delivered</span>
          )}
        </div>
      </div>
    </>
  );
}

function MMoney({ s }: { s: DemoState }) {
  return (
    <>
      <Title sub="Customer payments go through Paystack to your bank.">Payouts</Title>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0,1fr))', gap: '1rem' }}>
        <div className="pricing-card vd-wallet-banner" style={{ padding: '1.25rem', ...fade(s.t, 50_000) }}>
          <p style={{ ...label, color: 'rgba(255,255,255,0.6)', margin: 0 }}>Sales · paid to your bank</p>
          <p className="mono" style={{ fontSize: '2rem', fontWeight: 800, margin: '0.5rem 0 0.25rem' }}>{naira(37_500)}</p>
          <p style={{ fontSize: '0.8rem', opacity: 0.7, margin: 0 }}>Order #{STORE.order} · scheduled for your next payout</p>
        </div>
        <div className="card" style={{ padding: '1.25rem', ...fade(s.t, 50_400) }}>
          <p style={{ ...label, margin: 0 }}>Your bank account</p>
          <p style={{ fontSize: '1.25rem', fontWeight: 800, margin: '0.5rem 0 0.25rem' }}>Demo Bank ••••4821</p>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-3)', margin: 0 }}>Venddly never holds your sales money.</p>
        </div>
      </div>
    </>
  );
}

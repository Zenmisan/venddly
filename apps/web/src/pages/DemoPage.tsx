import { formatNairaFromKobo } from '@venddly/shared';
import { Banknote, Bell, Check, CreditCard, Home, Inbox, Landmark, Package, Pause, Play, RotateCcw, ShoppingBag, Smartphone, Truck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useState, type CSSProperties, type ReactNode } from 'react';
import { Logo } from '../components/brand/Logo';
import { ChatBubble } from '../components/ui/ChatBubble';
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
      <div className="relative shrink-0 overflow-hidden bg-canvas text-fg" style={{ width: W, height: H, transform: `scale(${scale})` }}>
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

/* ---------- Merchant app ---------- */

const NAV: Array<[DemoState['merchant']['screen'] | 'home', string, LucideIcon]> = [
  ['home', 'Home', Home],
  ['inbox', 'Inbox', Inbox],
  ['order', 'Orders', Package],
  ['catalog', 'Catalog', ShoppingBag],
  ['money', 'Payouts', Banknote],
];

function MerchantApp({ s }: { s: DemoState }) {
  const m = s.merchant;
  const navActive = m.screen === 'chat' ? 'inbox' : m.screen;
  return (
    <div className="relative flex h-[800px] w-[1130px] overflow-hidden rounded-3xl border border-line bg-canvas shadow-xl">
      <aside className="flex w-[230px] flex-col gap-2 border-r border-line bg-surface p-5">
        <span className="pb-4 text-[15px] text-fg-secondary">Venddly · {STORE.name}</span>
        {NAV.map(([id, label, Icon]) => (
          <span key={id} className={cn('flex items-center gap-3 rounded-xl px-4 py-3 text-[18px]', navActive === id ? 'bg-accent-subtle font-semibold text-link' : 'text-fg-secondary')}>
            <Icon className="size-5" strokeWidth={1.5} aria-hidden />
            {label}
            {id === 'inbox' && m.handoff && <span className="ml-auto rounded-full bg-danger px-2 text-[14px] text-fg-inverse">1</span>}
          </span>
        ))}
        <div className="flex-1" />
        <span className="flex items-center gap-2 rounded-xl bg-accent-subtle px-4 py-3 text-[15px] text-link">
          <span className="size-2 rounded-full bg-accent" /> {m.takenOver ? 'You are replying' : 'AI live'}
        </span>
      </aside>
      <main className="flex min-w-0 flex-1 flex-col p-8">
        {m.screen === 'inbox' && <MInbox s={s} />}
        {m.screen === 'catalog' && <MCatalog s={s} />}
        {m.screen === 'chat' && <MChat s={s} />}
        {m.screen === 'order' && <MOrder s={s} />}
        {m.screen === 'money' && <MMoney s={s} />}
      </main>
      {s.toast && (
        <div className="absolute bottom-6 right-6 flex w-[400px] gap-3 rounded-2xl border border-line bg-surface p-4 shadow-lg" style={fade(s.t, s.toast.title.startsWith('New') ? 36_800 : 21_400)}>
          <Bell className="mt-0.5 size-6 shrink-0 text-link" strokeWidth={1.5} aria-hidden />
          <span className="flex flex-col gap-1">
            <span className="text-[18px] font-semibold">{s.toast.title}</span>
            <span className="text-[16px] text-fg-secondary">{s.toast.body}</span>
          </span>
        </div>
      )}
    </div>
  );
}

const Title = ({ children, sub }: { children: ReactNode; sub?: ReactNode }) => (
  <div className="mb-6 flex flex-col gap-1">
    <h2 className="text-[34px] font-semibold tracking-tight">{children}</h2>
    {sub && <p className="text-[17px] text-fg-secondary">{sub}</p>}
  </div>
);

function MInbox({ s }: { s: DemoState }) {
  const latest = s.messages.at(-1);
  const rows = [
    ...(latest ? [{ name: STORE.buyer, text: latest.text.split('\n')[0]!, when: 'Now', tag: s.typing ? 'AI is replying' : 'AI handled', fresh: true }] : []),
    { name: 'Tunde', text: 'Is the blue one still available?', when: '9:12', tag: 'AI handled', fresh: false },
    { name: 'Kemi', text: 'Thank you, I got it!', when: 'Yesterday', tag: 'AI handled', fresh: false },
  ];
  return (
    <>
      <Title sub="Every chat on your WhatsApp number. The AI answers, you watch.">Inbox</Title>
      <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
        {rows.map((r, i) => (
          <div key={r.name} className={cn('flex items-center gap-4 px-5 py-4', i > 0 && 'border-t border-line')} style={r.fresh ? fade(s.t, 4_500) : undefined}>
            <span className="flex size-12 items-center justify-center rounded-full bg-accent-subtle text-[19px] font-semibold text-link">{r.name[0]}</span>
            <span className="flex min-w-0 flex-1 flex-col">
              <span className="text-[19px] font-semibold">{r.name}</span>
              <span className="truncate text-[16px] text-fg-secondary">{r.text}</span>
            </span>
            <span className="flex flex-col items-end gap-1">
              <span className="text-[14px] text-fg-secondary">{r.when}</span>
              <span className={cn('rounded-full px-3 py-0.5 text-[14px]', r.fresh ? 'bg-accent-subtle text-link' : 'bg-subtle text-fg-secondary')}>{r.tag}</span>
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
      <div className="flex flex-col overflow-hidden rounded-2xl border border-line bg-surface">
        {rows.map((r, i) => (
          <div key={r.name} className={cn('flex items-center gap-4 px-5 py-4', i > 0 && 'border-t border-line', r.focus && m.held > 0 && 'bg-accent-subtle/60')}>
            <span className="flex size-12 items-center justify-center rounded-lg bg-subtle text-link">
              <ShoppingBag className="size-6" strokeWidth={1.5} aria-hidden />
            </span>
            <span className="flex flex-1 flex-col">
              <span className="text-[19px] font-semibold">{r.name}</span>
              <span className="text-[16px] text-fg-secondary tabular-nums">{naira(r.price)}</span>
            </span>
            {r.note && (
              <span className="rounded-full bg-warning-subtle px-3 py-1 text-[15px] text-warning" style={r.focus ? fade(s.t, 12_600) : undefined}>
                {r.note}
              </span>
            )}
            <span className="w-28 text-right text-[18px] tabular-nums">{r.stock} in stock</span>
          </div>
        ))}
      </div>
      <div className="mt-6 flex items-center gap-3 rounded-2xl border border-line bg-surface px-5 py-4 text-[17px]" style={fade(s.t, 13_200)}>
        <Truck className="size-5 text-link" strokeWidth={1.5} aria-hidden />
        Delivery zone matched: <strong>Lekki · {naira(2_000)}</strong>
      </div>
    </>
  );
}

function MChat({ s }: { s: DemoState }) {
  const m = s.merchant;
  const typed = 'For you, ₦37,500 with delivery.';
  const typing = s.typing === 'owner' ? typed.slice(0, Math.floor(typed.length * appear(s.t, 24_800, 2_000))) : '';
  return (
    <>
      <Title sub="Chioma · WhatsApp">Chat</Title>
      {m.handoff && !m.takenOver && (
        <div className="mb-4 flex items-center gap-4 rounded-2xl bg-warning-subtle px-5 py-4" style={fade(s.t, 21_400)}>
          <span className="flex-1 text-[18px] text-warning">Chioma asked for a discount. Your rule says discounts need you, so the AI is waiting.</span>
          <span className={cn('rounded-xl px-5 py-3 text-[17px] font-semibold text-fg-inverse', m.takeOverPressed ? 'bg-accent/70' : 'bg-accent')}>Take over</span>
        </div>
      )}
      {m.takenOver && (
        <div className="mb-4 flex items-center gap-4 rounded-2xl bg-accent-subtle px-5 py-4" style={fade(s.t, 23_600)}>
          <span className="flex-1 text-[18px] text-link">You are replying. The AI is paused in this chat.</span>
          <span className="rounded-xl border border-accent px-5 py-3 text-[17px] font-semibold text-link">Hand back to AI</span>
        </div>
      )}
      {!m.handoff && s.t >= 29_000 && (
        <div className="mb-4 rounded-2xl bg-accent-subtle px-5 py-4 text-[18px] text-link" style={fade(s.t, 29_000)}>
          Handed back. The AI sends the payment link at your price.
        </div>
      )}
      <div className="flex flex-1 flex-col justify-end gap-3 overflow-hidden rounded-2xl border border-line bg-surface p-5 [&_*]:!text-[16px]">
        {s.messages.slice(-5).map((msg) => (
          <ChatBubble key={msg.id} sender={msg.from === 'buyer' ? 'buyer' : msg.from === 'ai' ? 'ai' : 'merchant'} label={msg.from === 'ai' ? STORE.ai : msg.from === 'owner' ? 'You' : STORE.buyer} className="max-w-[440px]">
            {msg.text}
          </ChatBubble>
        ))}
        {s.typing === 'ai' && <Dots t={s.t} className="self-end bg-accent-subtle" />}
      </div>
      <div className="mt-4 flex items-center rounded-2xl border border-line bg-surface px-5 py-4 text-[18px]">
        {typing ? <span>{typing}<span className="ml-0.5 inline-block h-5 w-0.5 bg-fg align-middle" /></span> : <span className="text-fg-secondary">{m.takenOver ? 'Type a reply' : 'Take over to reply'}</span>}
      </div>
    </>
  );
}

function MOrder({ s }: { s: DemoState }) {
  const m = s.merchant;
  const out = m.orderStatus === 'OUT_FOR_DELIVERY';
  return (
    <>
      <Title sub={`${STORE.buyer} · Lekki · paid by Paystack`}>Order #{STORE.order}</Title>
      <div className="grid grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] gap-6">
        <div className="flex flex-col gap-3 rounded-2xl border border-line bg-surface p-6 text-[18px] tabular-nums">
          <span className="flex justify-between"><span>2 × Ankara bag (Red)</span><span>{naira(37_000)}</span></span>
          <span className="flex justify-between"><span>Delivery to Lekki</span><span>{naira(2_000)}</span></span>
          <span className="flex justify-between text-fg-secondary"><span>Discount (you approved)</span><span>−{naira(1_500)}</span></span>
          <span className="flex justify-between border-t border-line pt-3 text-[22px] font-semibold"><span>Total</span><span>{naira(37_500)}</span></span>
        </div>
        <div className="flex flex-col gap-4 rounded-2xl border border-line bg-surface p-6">
          <span className={cn('self-start rounded-full px-4 py-1 text-[16px] font-semibold', out ? 'bg-accent-subtle text-link' : 'bg-success-subtle text-success')}>{out ? 'Out for delivery' : 'Paid'}</span>
          <span className="text-[17px] text-fg-secondary">{out ? `${STORE.buyer} got a WhatsApp update with a tracking link.` : 'Stock updated. Pack the order, then mark it out for delivery.'}</span>
          <div className="flex-1" />
          {!out ? (
            <span className={cn('rounded-xl py-4 text-center text-[18px] font-semibold text-fg-inverse', m.deliveryPressed ? 'bg-accent/70' : 'bg-accent')}>Mark out for delivery</span>
          ) : (
            <span className="rounded-xl border border-line py-4 text-center text-[18px] text-fg-secondary" style={fade(s.t, 43_500)}>Mark delivered</span>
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
      <div className="grid grid-cols-2 gap-6">
        <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-6" style={fade(s.t, 50_000)}>
          <span className="text-[15px] uppercase text-fg-secondary">Sales · paid to your bank</span>
          <span className="text-[40px] font-semibold tabular-nums">{naira(37_500)}</span>
          <span className="text-[17px] text-fg-secondary">Order #{STORE.order} · scheduled for your next payout</span>
        </div>
        <div className="flex flex-col gap-2 rounded-2xl border border-line bg-surface p-6" style={fade(s.t, 50_400)}>
          <span className="text-[15px] uppercase text-fg-secondary">Your bank account</span>
          <span className="text-[28px] font-semibold">Demo Bank ••••4821</span>
          <span className="text-[17px] text-fg-secondary">Venddly never holds your sales money.</span>
        </div>
      </div>
    </>
  );
}

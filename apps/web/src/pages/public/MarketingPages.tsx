import { ArrowRight, BadgeCheck, CheckCircle, Clock, Banknote, Bell, Boxes, Hand, MessageCircle, ShieldCheck, ShoppingBag, Sparkles, Truck, UserRoundX, Users } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router';
import { ChatBubble } from '../../components/ui/ChatBubble';

/**
 * Marketing pages (no Figma frames yet). Copy comes from the UI/UX plan and master brief only:
 * no invented numbers, testimonials or prices. Pricing waits on final plan prices.
 */


/** VendorMind LegalPage.tsx page head: centered badge, display title, lede. */
export function PageHead({ badge, Icon, title, lede }: { badge: string; Icon: LucideIcon; title: string; lede?: string }) {
  return (
    <div style={{ textAlign: 'center', maxWidth: 720, margin: '0 auto 3.5rem' }}>
      <div className="badge" style={{ background: 'rgba(99,102,241,0.12)', color: '#818CF8', margin: '0 auto 1rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
        <Icon size={13} /> {badge}
      </div>
      <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 800, margin: '0 0 0.75rem', letterSpacing: '-0.02em', lineHeight: 1.2 }}>{title}</h1>
      {lede && <p style={{ color: 'var(--text-2)', fontSize: '1.1rem', lineHeight: 1.6, margin: 0 }}>{lede}</p>}
    </div>
  );
}

function Cta({ title = 'Ready to let your WhatsApp sell for you?', body = 'Set up takes a few minutes. You can test the AI privately before customers see it.' }: { title?: string; body?: string }) {
  return (
    <div className="card-raised" style={{ padding: '3rem 2.5rem', maxWidth: 760, margin: '0 auto', textAlign: 'center', background: 'var(--surface-raised)' }}>
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.7rem', fontWeight: 800, margin: '0 0 0.5rem' }}>{title}</h2>
      <p style={{ color: 'var(--text-2)', fontSize: '0.98rem', margin: '0 0 1.75rem', lineHeight: 1.6 }}>{body}</p>
      <Link to="/signup" className="btn-primary" style={{ padding: '0.85rem 1.75rem', fontSize: '0.95rem', textDecoration: 'none', display: 'inline-flex' }}>
        Create your store <ArrowRight size={15} />
      </Link>
    </div>
  );
}

export const TONES = ['#818CF8', '#F59E0B', '#10B981', '#3B82F6', '#EC4899', '#8B5CF6'];
const tint = (c: string) => `${c}1f`;

function Feature({ icon: Icon, title, body, tone }: { icon: LucideIcon; title: string; body: string; tone: string }) {
  return (
    <div className="card-raised" style={{ padding: '1.75rem' }}>
      <div style={{ width: 44, height: 44, borderRadius: 12, background: tint(tone), color: tone, display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1.1rem' }}>
        <Icon size={22} aria-hidden />
      </div>
      <h3 style={{ fontSize: '1.15rem', fontWeight: 800, margin: '0 0 0.5rem' }}>{title}</h3>
      <p style={{ color: 'var(--text-2)', fontSize: '0.95rem', lineHeight: 1.65, margin: 0 }}>{body}</p>
    </div>
  );
}

function ChatDemo() {
  return (
    <div className="flex w-full max-w-sm flex-col overflow-hidden rounded-2xl border border-line bg-surface shadow-sm" aria-label="Example WhatsApp chat">
      <div className="flex items-center gap-3 bg-accent px-4 py-3 text-fg-inverse">
        <span className="type-label flex size-9 items-center justify-center rounded-full bg-fg-inverse/20">M</span>
        <span className="flex flex-col">
          <span className="type-label">Mama Cee's Fabrics</span>
          <span className="type-caption opacity-80">WhatsApp</span>
        </span>
      </div>
      <div className="flex flex-col gap-2 bg-canvas p-3">
        <ChatBubble sender="buyer">Hi, how much is the ankara bag?</ChatBubble>
        <ChatBubble sender="ai" label="Amaka">
          The ankara bag is ₦18,500. We have red and blue. Which one would you like?
        </ChatBubble>
        <ChatBubble sender="buyer">Red. Deliver to Lekki</ChatBubble>
        <ChatBubble sender="ai" label="Amaka">
          Red bag plus Lekki delivery is ₦21,000. Here is your secure Paystack link to pay.
        </ChatBubble>
      </div>
    </div>
  );
}

const GROUPS: Array<{ title: string; items: Array<{ icon: LucideIcon; title: string; body: string }> }> = [
  {
    title: 'Selling',
    items: [
      { icon: Sparkles, title: 'Your own AI, your own voice', body: 'Name your assistant and pick its tone: friendly, professional, playful or Pidgin-friendly.' },
      { icon: Boxes, title: 'Live stock', body: 'The AI only sells what you have. Sold-out items stop being offered, and low stock alerts you.' },
      { icon: ShoppingBag, title: 'Cart and checkout in chat', body: 'Quotes, variants, delivery fees and a Paystack payment link, all inside WhatsApp.' },
      { icon: Truck, title: 'Delivery zones', body: 'Set fees per area. Outside your zones, the AI asks you for a price.' },
    ],
  },
  {
    title: 'Staying in control',
    items: [
      { icon: Hand, title: 'Human takeover inbox', body: 'See every chat. Step in with one tap and hand back to the AI when you are done.' },
      { icon: BadgeCheck, title: 'Approval rules', body: 'Decide when the AI must ask you: discounts, big orders, refunds, custom quotes.' },
      { icon: UserRoundX, title: 'Personal chat protection', body: 'Ignore list, chat modes and a quiet mode for personal chats on your number.' },
      { icon: Bell, title: 'Alerts', body: 'Hear about new paid orders, chats that need you, low stock and credit warnings.' },
    ],
  },
  {
    title: 'Money and team',
    items: [
      { icon: Banknote, title: 'Paystack payouts', body: 'Customers pay through Paystack and your share goes straight to your bank account.' },
      { icon: ShieldCheck, title: 'Clear refunds and disputes', body: 'Refund from the order, answer disputes with proof, and see any money owed.' },
      { icon: Users, title: 'Staff access', body: 'Invite staff to reply to chats and manage orders. Only the owner sees billing and payouts.' },
      { icon: MessageCircle, title: 'Order tracking for buyers', body: 'Customers get a tracking and receipt page, no login needed.' },
    ],
  },
];

/** Features page "/features". */
export function FeaturesPage() {
  return (
    <div>
      <PageHead badge="Complete feature set" Icon={Sparkles} title="Everything you need to sell on WhatsApp without being on your phone all day" lede="Venddly is not a menu bot. It answers like your best salesperson, sells only what is in stock, takes payment through Paystack, and lets you step in any time." />
      <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem', maxWidth: 960, margin: '0 auto 4rem' }}>
        {GROUPS.map((g, gi) => (
          <section key={g.title}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800, margin: '0 0 1.25rem', color: TONES[gi % TONES.length] }}>{g.title}</h2>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 380px), 1fr))', gap: '1.25rem' }}>
              {g.items.map((f, i) => (
                <Feature key={f.title} {...f} tone={TONES[(gi + i) % TONES.length]!} />
              ))}
            </div>
          </section>
        ))}
      </div>
      <Cta />
    </div>
  );
}

const STEPS = [
  { title: 'Create your store', body: 'Add your store name and what you sell. It takes about a minute.' },
  { title: 'Link your WhatsApp', body: 'Use a pairing code or QR code, like WhatsApp Web. Your number stays yours.' },
  { title: 'Protect personal chats', body: 'Pick the contacts the AI must never answer.' },
  { title: 'Add your products', body: 'Name, price, photo and stock. Add a few now and the rest later.' },
  { title: 'Meet your AI', body: 'Name it, choose its tone, and chat with it privately to test it.' },
  { title: 'Add your bank account', body: 'Where Paystack sends your share of each sale.' },
  { title: 'Go live', body: 'The AI starts replying to customers. You can pause it or take over any chat.' },
];

/** How it works page "/how-it-works": VendorMind's numbered step cards. */
export function HowItWorksPage() {
  return (
    <div>
      <PageHead badge="Setup guide" Icon={Clock} title="From sign-up to your first AI sale" lede="You set it up once from your phone. After that the AI handles the chats, and you step in when it needs you." />
      <div className="vd-hiw-grid" style={{ maxWidth: 1000, margin: '0 auto 4rem', display: 'grid', gridTemplateColumns: 'minmax(0, 1.2fr) minmax(0, 0.8fr)', gap: '2rem', alignItems: 'start' }}>
        <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          {STEPS.map((st, i) => (
            <li key={st.title} className="card-raised" style={{ padding: '1.75rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '1rem', marginBottom: '0.6rem' }}>
                <span style={{ fontSize: '2.2rem', fontWeight: 900, color: TONES[i % TONES.length], fontFamily: 'var(--font-display)', lineHeight: 1 }}>{String(i + 1).padStart(2, '0')}</span>
                <h3 style={{ fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>{st.title}</h3>
              </div>
              <p style={{ color: 'var(--text-2)', fontSize: '0.98rem', lineHeight: 1.65, margin: 0 }}>{st.body}</p>
            </li>
          ))}
        </ol>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem', position: 'sticky', top: 96 }}>
          <div className="card-raised" style={{ padding: '1.75rem' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.2rem', fontWeight: 800, margin: '0 0 0.4rem' }}>What your customer sees</h2>
            <p style={{ color: 'var(--text-2)', fontSize: '0.9rem', margin: '0 0 1.25rem' }}>A normal WhatsApp chat with your store. They never see the Venddly name.</p>
            <ChatDemo />
          </div>
          <div className="card-raised" style={{ padding: '1.5rem', borderLeft: '3px solid #10B981' }}>
            <p style={{ margin: 0, fontWeight: 800, display: 'flex', alignItems: 'center', gap: 8 }}>
              <CheckCircle size={18} color="#10B981" /> When the customer pays
            </p>
            <p style={{ margin: '0.5rem 0 0', color: 'var(--text-2)', fontSize: '0.9rem', lineHeight: 1.6 }}>
              Paystack takes the payment, sends your share to your bank, and you get an order to pack and deliver. The customer gets a tracking page.
            </p>
          </div>
        </div>
      </div>
      <Cta title="Set it up in a few minutes" />
    </div>
  );
}

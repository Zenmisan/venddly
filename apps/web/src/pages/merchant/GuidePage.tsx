import { ArrowRight, Bot, BookOpen, CreditCard, LifeBuoy, MessageSquare, Package, Rocket, type LucideIcon } from 'lucide-react';
import { Link } from 'react-router';

interface GuideStep {
  title: string;
  body: string;
  to: string;
  cta: string;
}
interface GuideSection {
  title: string;
  desc: string;
  Icon: LucideIcon;
  color: string;
  steps: GuideStep[];
}

/** Each step links to the real screen where it is done. Keep the links in step with router.tsx. */
const SECTIONS: GuideSection[] = [
  {
    title: 'Get ready to sell',
    desc: 'The basics your AI needs before it talks to customers.',
    Icon: Rocket,
    color: '#818CF8',
    steps: [
      { title: 'Keep WhatsApp connected', body: 'Your AI replies through your linked number. If it disconnects, relink with a new pairing code or QR code.', to: '/app/settings/whatsapp', cta: 'WhatsApp connection' },
      { title: 'Add your bank account', body: 'Customers can only pay once Paystack knows where to send your money.', to: '/app/settings/payout', cta: 'Payout account' },
      { title: 'Protect personal chats', body: 'Family, friends and suppliers on the list never get AI replies.', to: '/app/settings/protected-chats', cta: 'Protected chats' },
      { title: 'Set delivery zones', body: 'Give each area a fee and an optional delivery time so the AI quotes the right total.', to: '/app/settings/delivery', cta: 'Delivery zones' },
    ],
  },
  {
    title: 'Keep your catalog right',
    desc: 'The AI only sells what is in your catalog, at your prices.',
    Icon: Package,
    color: '#F59E0B',
    steps: [
      { title: 'Add products with photos', body: 'Name, price, stock and a clear photo. Add variants for sizes and colours, or upload many at once from Excel.', to: '/app/catalog', cta: 'Catalog' },
      { title: 'Update stock as it changes', body: 'Sold-out items stop being offered. Items are held for 30 minutes while a customer pays.', to: '/app/catalog', cta: 'Catalog' },
    ],
  },
  {
    title: 'Shape your AI',
    desc: 'How it sounds, when it works and when it asks you first.',
    Icon: Bot,
    color: '#10B981',
    steps: [
      { title: 'Store brief', body: 'Write how it greets buyers, what it should know about your shop, and answers to the questions buyers ask most.', to: '/app/ai/brief', cta: 'Store brief' },
      { title: 'Name and tone', body: 'Choose its name and how it speaks.', to: '/app/ai/personality', cta: 'Personality' },
      { title: 'Approval rules', body: 'Decide when the AI must ask you first, for example discounts, large orders or refunds.', to: '/app/ai/rules', cta: 'Rules' },
      { title: 'Business hours and away message', body: 'Choose whether the AI keeps selling after hours and what customers see when it is off.', to: '/app/ai/hours', cta: 'Hours' },
      { title: 'Review its answers', body: 'Read through recent replies and correct anything it should say differently.', to: '/app/ai/review', cta: 'Review' },
    ],
  },
  {
    title: 'Run your day',
    desc: 'Where to look each day.',
    Icon: MessageSquare,
    color: '#3B82F6',
    steps: [
      { title: 'Answer chats that need you', body: 'Chats waiting for you are marked in the Inbox. Take over any chat, then resume the AI when you are done.', to: '/app/inbox', cta: 'Inbox' },
      { title: 'Approve and ship orders', body: 'Approve orders that hit your rules, then move paid orders along until they are delivered.', to: '/app/orders', cta: 'Orders' },
      { title: 'Check your insights', body: 'See what sold, what customers asked for, and ask questions about your store.', to: '/app/insights', cta: 'Insights' },
    ],
  },
  {
    title: 'Money and plan',
    desc: 'Getting paid and keeping the AI running.',
    Icon: CreditCard,
    color: '#EC4899',
    steps: [
      { title: 'Track your payouts', body: 'Paystack pays your share straight to your bank. See each payout, your payout speed and anything owed from refunds.', to: '/app/money', cta: 'Payouts' },
      { title: 'Watch your AI usage', body: 'Your plan pays for AI conversations. Top up or change plan before you run out so the AI keeps replying.', to: '/app/plan', cta: 'Plan and credits' },
    ],
  },
];

/** Platform guide "/app/guide" (Venddly only, designed in VendorMind's Settings / Insights card style). */
export function GuidePage() {
  return (
    <div>
      <div className="page-header animate-fade-up" style={{ marginBottom: '1.75rem' }}>
        <div className="badge" style={{ background: 'rgba(99,102,241,0.12)', color: '#818CF8', marginBottom: '0.65rem' }}>
          <BookOpen size={13} /> Platform guide
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, margin: 0 }}>How to get the most from Venddly</h1>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-3)', marginTop: '0.35rem', maxWidth: 620 }}>
          A short tour of what to set up and where to look each day. Every step opens the screen where you do it.
        </p>
      </div>

      <div className="vd-guide-grid">
        <nav className="card animate-fade-up-1 vd-guide-toc" aria-label="Guide sections" style={{ padding: '1rem' }}>
          <p style={{ fontSize: '0.7rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-3)', margin: '0.25rem 0.5rem 0.6rem' }}>On this page</p>
          {SECTIONS.map((s, i) => (
            <a key={s.title} href={`#guide-${i}`} className="vd-guide-toc-link">
              <s.Icon size={14} color={s.color} />
              {s.title}
            </a>
          ))}
          <Link to="/help" className="vd-guide-toc-link" style={{ marginTop: '0.5rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '0.75rem' }}>
            <LifeBuoy size={14} color="var(--text-3)" />
            Help center
          </Link>
        </nav>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', minWidth: 0 }}>
          {SECTIONS.map((s, i) => (
            <section key={s.title} id={`guide-${i}`} className="card-raised animate-fade-up-2" style={{ padding: '1.5rem', scrollMarginTop: '5rem' }}>
              <div style={{ display: 'flex', gap: '0.85rem', alignItems: 'center', marginBottom: '1.1rem' }}>
                <span style={{ width: 40, height: 40, borderRadius: 12, background: `color-mix(in srgb, ${s.color} 14%, transparent)`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <s.Icon size={19} color={s.color} />
                </span>
                <div>
                  <h2 style={{ fontSize: '1.1rem', fontWeight: 800, margin: 0 }}>{s.title}</h2>
                  <p style={{ fontSize: '0.8rem', color: 'var(--text-3)', margin: '0.15rem 0 0' }}>{s.desc}</p>
                </div>
              </div>
              <ol style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '0.75rem' }}>
                {s.steps.map((st, n) => (
                  <li key={st.title} className="card vd-guide-step">
                    <span className="mono vd-guide-num" style={{ color: s.color }}>{String(n + 1).padStart(2, '0')}</span>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p style={{ margin: 0, fontWeight: 700, fontSize: '0.92rem' }}>{st.title}</p>
                      <p style={{ margin: '0.2rem 0 0', fontSize: '0.82rem', color: 'var(--text-2)', lineHeight: 1.6 }}>{st.body}</p>
                    </div>
                    <Link to={st.to} className="btn-ghost vd-guide-cta" style={{ textDecoration: 'none' }}>
                      {st.cta} <ArrowRight size={13} />
                    </Link>
                  </li>
                ))}
              </ol>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}

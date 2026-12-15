import { BookOpen, Bot, Building2, Code2, CreditCard, Heart, MessageCircle, PenLine, Search, ShieldCheck, ShoppingCart, Sparkles, Wallet, Zap, type LucideIcon } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Link } from 'react-router';
import { CONTACT } from './ContactPage';
import { PageHead, TONES } from './MarketingPages';

/* ------------------------------------------------------------------ */
/* Help center                                                         */
/* ------------------------------------------------------------------ */

interface Faq {
  q: string;
  a: string;
}
interface FaqGroup {
  title: string;
  desc: string;
  Icon: LucideIcon;
  items: Faq[];
}

/** Answers describe what the product actually does today. Keep them in step with the app. */
const HELP: FaqGroup[] = [
  {
    title: 'Getting started',
    desc: 'Setting up your store and going live',
    Icon: Zap,
    items: [
      { q: 'What do I need to get started?', a: 'Your WhatsApp Business number on a phone you can reach, a few products with prices, and the bank account you want Paystack to pay you into. Setup is done step by step from your phone or computer.' },
      { q: 'Does Venddly use my own WhatsApp number?', a: 'Yes. You link the number your customers already message, with a pairing code or a QR code, the same way WhatsApp Web links. Customers keep chatting with your store as normal and never see the Venddly name.' },
      { q: 'Can I test the AI before customers see it?', a: 'Yes. The setup has a practice step where you chat with your AI privately. It stays off for customers until you choose to go live.' },
      { q: 'How do I stop the AI replying to friends and family?', a: 'Add them as protected chats during setup or later in Settings. The AI never replies to protected chats, and you can mark any other chat as personal from the Inbox.' },
    ],
  },
  {
    title: 'Products and stock',
    desc: 'Catalog, variants and stock',
    Icon: ShoppingCart,
    items: [
      { q: 'How do I add my products?', a: 'Add them one by one in Catalog with a name, price, photo and stock, or upload an Excel or CSV sheet. Download the template from the Catalog page to see the columns.' },
      { q: 'Will the AI sell something I do not have?', a: 'No. The AI only offers items with stock. When a customer starts paying, the items are held for them so two people cannot buy the last one. Sold-out items stop being offered.' },
      { q: 'What about items I make to order?', a: 'Mark the product as made to order. The AI can still take the order without a stock count.' },
      { q: 'How does delivery pricing work?', a: 'Set delivery zones with a fee and an optional delivery time in Settings. The AI adds the right fee for the customer\'s area. If an area is not covered, it asks you for a price.' },
    ],
  },
  {
    title: 'Orders and payments',
    desc: 'How customers pay and how you get paid',
    Icon: CreditCard,
    items: [
      { q: 'How do customers pay?', a: 'The AI sends a secure Paystack payment link inside the chat. Customers can pay by card, bank transfer or USSD without leaving WhatsApp. A paid order then appears in Orders.' },
      { q: 'When do I get my money?', a: 'Paystack pays your share straight to your bank account. Venddly never holds your sales money. New stores are paid weekly at first, then the next business day once the store reaches the next level. You can see your level under Payouts.' },
      { q: 'How much does Venddly take from a sale?', a: 'Our cut is 5% of each sale. It is shown on every order and in your payouts.' },
      { q: 'What happens when I refund an order?', a: 'Start the refund from the order. Paystack returns the money to the customer. If the money was already paid out to you, the amount is recovered from your next payouts, and you can see what is owed under Payouts.' },
    ],
  },
  {
    title: 'Your AI assistant',
    desc: 'Conversations, rules and taking over',
    Icon: Bot,
    items: [
      { q: 'What can the AI do?', a: 'Answer questions about your products, prices and delivery, build the customer\'s cart, and send the payment link. It uses the name and tone you choose and only quotes prices from your catalog.' },
      { q: 'How do I take over a chat?', a: 'Open the chat in the Inbox and tap Take over. The AI stops replying in that chat until you tap Resume AI. The customer does not see the switch.' },
      { q: 'When does the AI ask me first?', a: 'When your rules say so, for example discounts, large orders or refunds. The chat is marked as needing you and you get an alert. You can change the rules in AI settings.' },
      { q: 'What happens outside my business hours?', a: 'Set your hours and an away message in AI settings. You choose whether the AI keeps selling or customers get your away message.' },
    ],
  },
  {
    title: 'Plans and credits',
    desc: 'AI conversations, top-ups and billing',
    Icon: Wallet,
    items: [
      { q: 'What does my plan pay for?', a: 'Your plan pays for AI conversations. Each plan includes a number of conversations a month. Pay as you go uses credits instead, where 1 credit is 1 AI conversation.' },
      { q: 'What happens when I run out?', a: 'On a monthly plan, a small extra allowance keeps the AI going and is added to your next bill. On Pay as you go, the AI keeps working until your last credit is used. Then it turns off and customers get your away message until you top up. We warn you when you have fewer than 200 left.' },
      { q: 'Do credits expire?', a: 'Yes. Credits expire a set number of days after you buy them. The expiry is shown before you pay and on the Plan and credits page.' },
      { q: 'How do I pay for my plan or credits?', a: 'With Paystack, from Plan and credits. Invoices are listed on the same page.' },
    ],
  },
  {
    title: 'Account and privacy',
    desc: 'Your team, your data and troubleshooting',
    Icon: ShieldCheck,
    items: [
      { q: 'Can my staff use Venddly?', a: 'Yes, depending on your plan. Invite them from Settings, Team access. Each role only sees what it needs, for example a sales role sees chats and orders but not payouts.' },
      { q: 'My WhatsApp shows as disconnected. What do I do?', a: 'Open Settings, WhatsApp connection, and relink with a new pairing code or QR code. Keep the phone online and charged while you link it. The AI pauses while the number is disconnected.' },
      { q: 'Can I download or delete my data?', a: 'Store owners can request a copy of their data or delete their account in Settings, Privacy and legal. You can also email us.' },
    ],
  },
];

/** Help center "/help": VendorMind LegalPage.tsx help layout (search, category cards, Q and A cards). */
export function HelpPage() {
  const [query, setQuery] = useState('');
  const [active, setActive] = useState<string | null>(null);
  const q = query.trim().toLowerCase();
  const groups = useMemo(
    () =>
      HELP.filter((g) => !active || g.title === active)
        .map((g) => ({ ...g, items: g.items.filter((f) => !q || f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q)) }))
        .filter((g) => g.items.length > 0),
    [q, active],
  );

  return (
    <div>
      <div style={{ textAlign: 'center', maxWidth: 640, margin: '0 auto 3rem' }}>
        <div className="badge" style={{ background: 'rgba(99,102,241,0.12)', color: '#818CF8', margin: '0 auto 1rem', display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <BookOpen size={13} /> Help center
        </div>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: 'clamp(2rem, 4vw, 3rem)', fontWeight: 800, margin: '0 0 1.25rem', letterSpacing: '-0.02em' }}>How can we help you?</h1>
        <div style={{ position: 'relative', maxWidth: 540, margin: '0 auto' }}>
          <Search size={18} color="var(--text-3)" style={{ position: 'absolute', left: 16, top: '50%', transform: 'translateY(-50%)' }} />
          <input
            type="search"
            aria-label="Search help"
            placeholder="Search for answers…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="input"
            style={{ width: '100%', padding: '0.9rem 1rem 0.9rem 2.8rem', borderRadius: 14, fontSize: '1rem' }}
          />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: '1.5rem', marginBottom: '4rem' }}>
        {HELP.map((g, i) => {
          const on = active === g.title;
          return (
            <button
              key={g.title}
              type="button"
              aria-pressed={on}
              onClick={() => setActive(on ? null : g.title)}
              className="card-raised"
              style={{ padding: '1.75rem', cursor: 'pointer', textAlign: 'left', font: 'inherit', color: 'inherit', border: on ? '2px solid #818CF8' : '1px solid var(--border)', transition: 'all 0.15s ease' }}
            >
              <g.Icon size={22} color={TONES[i % 3]} />
              <p style={{ fontSize: '1.1rem', fontWeight: 800, margin: '1rem 0 0.35rem' }}>{g.title}</p>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-2)', margin: 0 }}>{g.desc}</p>
            </button>
          );
        })}
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '3rem', maxWidth: 900, margin: '0 auto' }}>
        {groups.length === 0 ? (
          <div className="card empty-state">
            <div className="empty-state-icon"><Search size={22} color="var(--text-3)" /></div>
            <p style={{ fontWeight: 800, margin: '0 0 0.25rem', color: 'var(--text-2)' }}>No answers match "{query}"</p>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-3)', margin: 0 }}>
              Try another word, or email <a href={`mailto:${CONTACT.support}`} style={{ color: '#818CF8' }}>{CONTACT.support}</a>.
            </p>
          </div>
        ) : (
          groups.map((g) => {
            const i = HELP.findIndex((x) => x.title === g.title);
            return (
              <section key={g.title}>
                <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.4rem', fontWeight: 800, color: TONES[i % 3], marginBottom: '1.25rem' }}>{g.title}</h2>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
                  {g.items.map((f) => (
                    <div key={f.q} className="card" style={{ padding: '1.5rem', background: 'var(--surface)' }}>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700, margin: '0 0 0.5rem' }}>{f.q}</h3>
                      <p style={{ fontSize: '0.95rem', color: 'var(--text-2)', lineHeight: 1.65, margin: 0 }}>{f.a}</p>
                    </div>
                  ))}
                </div>
              </section>
            );
          })
        )}
        <div className="card-raised" style={{ padding: '2rem', textAlign: 'center' }}>
          <p style={{ margin: 0, fontSize: '1.15rem', fontWeight: 800 }}>Still stuck?</p>
          <p style={{ margin: '0.4rem 0 1.25rem', color: 'var(--text-2)', fontSize: '0.95rem' }}>Email us with your store name and what you were trying to do. We read every message.</p>
          <Link to="/contact" className="btn-primary" style={{ textDecoration: 'none', display: 'inline-flex' }}>
            Contact support
          </Link>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* About                                                               */
/* ------------------------------------------------------------------ */

/**
 * About "/about". PLACEHOLDER copy (founder, 2026-12-09): a short, general note about the founder until
 * the real story is written. Keep it free of invented numbers, names, customers or dates.
 */
export function AboutPage() {
  const blocks: Array<{ title: string; Icon: LucideIcon; body: string[]; tone: string }> = [
    {
      title: 'Who is building Venddly',
      Icon: Code2,
      tone: TONES[0]!,
      body: [
        'Venddly is built by a software developer who makes tools for creators and small businesses. Most of that work starts the same way: watching how people actually sell, then removing the parts that eat their day.',
        'Outside of shipping code, that means a lot of time around small shop owners, side hustlers and creators, listening to what slows them down.',
      ],
    },
    {
      title: 'Why WhatsApp',
      Icon: MessageCircle,
      tone: TONES[1]!,
      body: [
        'Across Nigeria, a huge amount of real selling already happens on WhatsApp. Customers do not need a new app or an account. They message a number, ask a question and buy.',
        'The problem is that the owner becomes the bottleneck. Every price, every "is it available?", every payment detail is typed by hand, often late at night. Sales are lost to slow replies, not to bad products.',
      ],
    },
    {
      title: 'Why build it',
      Icon: Heart,
      tone: TONES[2]!,
      body: [
        'Venddly started from one question: what if a small business could keep selling on WhatsApp without the owner answering every message?',
        'The answer is an AI that knows your products, quotes your real prices, takes payment through Paystack, and hands the chat back to you the moment it matters. You stay in charge. It does the typing.',
      ],
    },
  ];
  return (
    <div>
      <PageHead
        badge="About Venddly"
        Icon={Building2}
        title="Built for the people who run their business from their phone."
        lede="Venddly gives small businesses and creators an AI sales assistant on the WhatsApp number their customers already use."
      />
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', maxWidth: 900, margin: '0 auto 3rem' }}>
        {blocks.map((b) => (
          <div key={b.title} className="card-raised" style={{ padding: '2.25rem' }}>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.5rem', fontWeight: 800, color: b.tone, margin: '0 0 1rem', display: 'flex', alignItems: 'center', gap: 10 }}>
              <b.Icon size={22} /> {b.title}
            </h2>
            {b.body.map((p, i) => (
              <p key={i} style={{ fontSize: '1.05rem', color: i === b.body.length - 1 ? 'var(--text)' : 'var(--text-2)', fontWeight: i === b.body.length - 1 ? 600 : 400, lineHeight: 1.7, margin: i === b.body.length - 1 ? 0 : '0 0 1rem' }}>
                {p}
              </p>
            ))}
          </div>
        ))}
      </div>
      <p style={{ textAlign: 'center', color: 'var(--text-3)', fontSize: '0.9rem' }}>
        Questions or ideas? <Link to="/contact" style={{ color: '#818CF8' }}>Get in touch</Link>.
      </p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Blog                                                                */
/* ------------------------------------------------------------------ */

/** Blog "/blog": no posts yet, so an honest empty state in VendorMind's blog styling. */
export function BlogPage() {
  return (
    <div>
      <PageHead badge="Venddly blog" Icon={PenLine} title="Notes on selling smarter on WhatsApp" lede="Guides for small businesses: answering faster, getting paid on time and keeping customers coming back." />
      <div className="card-raised" style={{ maxWidth: 700, margin: '0 auto', padding: '3.5rem 2.5rem', textAlign: 'center' }}>
        <div style={{ width: 56, height: 56, borderRadius: 16, background: 'rgba(99,102,241,0.12)', color: '#818CF8', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 1.25rem' }}>
          <Sparkles size={26} />
        </div>
        <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, margin: '0 0 0.5rem' }}>No posts yet. The first one is being written.</h2>
        <p style={{ color: 'var(--text-2)', fontSize: '0.98rem', lineHeight: 1.65, margin: '0 auto 1.75rem', maxWidth: 520 }}>
          Like a good AI reply, we would rather get it right than rush it. Practical guides for WhatsApp sellers will appear here soon. In the meantime, the help center answers the common questions.
        </p>
        <div style={{ display: 'flex', gap: '0.75rem', justifyContent: 'center', flexWrap: 'wrap' }}>
          <Link to="/help" className="btn-primary" style={{ textDecoration: 'none' }}>
            Visit the help center
          </Link>
          <Link to="/how-it-works" className="btn-secondary" style={{ textDecoration: 'none' }}>
            See how Venddly works
          </Link>
        </div>
      </div>
    </div>
  );
}

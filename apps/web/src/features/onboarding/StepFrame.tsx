import type { FormEvent, ReactNode } from 'react';
import { Link } from 'react-router';
import { ArrowLeft, BadgeCheck, MessageCircle, Package, Rocket, ShieldCheck, Smartphone, Sparkles, Store, UserPlus, Wallet, Wifi, type LucideIcon } from 'lucide-react';
import { Button, buttonClass } from '../../components/ui/Button';
import markUrl from '../../assets/logo-mark.webp';
import { cn } from '../../lib/cn';
import { BuyerPreview } from './BuyerPreview';
import { ONBOARDING_STEPS, type StepContext, type StepSlug } from './steps';

export interface FooterAction {
  label: string;
  /** Link target; omit for a submit button. */
  to?: string;
  onClick?: () => void;
  loading?: boolean;
  disabled?: boolean;
}

export interface StepFrameProps {
  ctx: StepContext;
  title: string;
  subtitle?: string;
  children?: ReactNode;
  /** The main button. Without `to` it submits the step form. */
  primary: FooterAction;
  /** Optional ghost button under the main one. */
  secondary?: FooterAction;
  onSubmit?: () => void;
}

/** Rail copy and quick tips per step (VendorMind Onboard.tsx step list + Quick Tip box). */
const STEP_META: Record<StepSlug, { desc: string; tip: string; Icon: LucideIcon }> = {
  'create-account': { desc: 'Your sign-in', Icon: UserPlus, tip: 'Use the phone number you check most. Venddly sends order and payment alerts to it.' },
  'store-profile': { desc: 'Business profile', Icon: Store, tip: 'Use the store name customers already know. The AI uses it when it greets them.' },
  'link-whatsapp': { desc: 'Connect number', Icon: Smartphone, tip: 'Keep the phone with your WhatsApp Business app online and charged while you link it.' },
  'protect-chats': { desc: 'Personal chats', Icon: ShieldCheck, tip: 'Add family and close friends so the AI never replies to them. You can change this later.' },
  products: { desc: 'Products and stock', Icon: Package, tip: 'Start with your best sellers. You can upload the rest from an Excel sheet in Catalog.' },
  'ai-personality': { desc: 'AI customization', Icon: Sparkles, tip: 'Friendly suits most shops. Pick the tone you would use with a regular customer.' },
  payout: { desc: 'Paystack payouts', Icon: Wallet, tip: 'Paystack pays customer money straight to this bank account. Venddly never holds it.' },
  'test-ai': { desc: 'Practice chat', Icon: MessageCircle, tip: 'Ask what your customers usually ask: prices, sizes, delivery. Fix answers before going live.' },
  'go-live': { desc: 'Review and launch', Icon: Rocket, tip: 'You can pause the AI or take over any chat at any time after you go live.' },
};

function Corner({ ctx }: { ctx: StepContext }) {
  const pill = (label: string, brand = false) => (
    <span className="badge" style={brand ? { background: 'rgba(99,102,241,0.12)', color: '#818CF8' } : { background: 'var(--surface-raised)', color: 'var(--text-3)' }}>
      {label}
    </span>
  );
  switch (ctx.step.corner) {
    case 'required':
      return pill('Required', true);
    case 'optional':
      return pill('Optional');
    case 'review':
      return pill('Review');
    case 'skip':
      return (
        <Link to={ctx.nextPath} className="btn-ghost" style={{ textDecoration: 'none', padding: '0.4rem 0.8rem' }}>
          Skip
        </Link>
      );
  }
}

function FooterButton({ action, variant }: { action: FooterAction; variant: 'primary' | 'ghost' }) {
  if (action.to) {
    return (
      <Link to={action.to} onClick={action.onClick} className={cn(buttonClass({ variant }), 'vd-onb-btn')}>
        {action.label}
      </Link>
    );
  }
  return (
    <Button
      type={variant === 'primary' ? 'submit' : 'button'}
      variant={variant}
      className="vd-onb-btn"
      loading={action.loading}
      disabled={action.disabled}
      onClick={variant === 'primary' ? undefined : action.onClick}
    >
      {action.label}
    </Button>
  );
}

/** Step rail: VendorMind's numbered vertical list with a connector line. */
function StepRail({ current }: { current: number }) {
  return (
    <ol aria-label="Setup steps" style={{ display: 'flex', flexDirection: 'column', gap: '0.1rem', position: 'relative', margin: '0.5rem 0', padding: 0, listStyle: 'none' }}>
      <li aria-hidden className="vd-onb-rail-line" />
      {ONBOARDING_STEPS.map((s, i) => {
        const n = i + 1;
        const isActive = n === current;
        const isCompleted = n < current;
        return (
          <li key={s.slug} aria-current={isActive ? 'step' : undefined} style={{ display: 'grid', gridTemplateColumns: '26px 1fr', gap: '1.25rem', alignItems: 'start', padding: '0.55rem 0.5rem', position: 'relative', zIndex: 1 }}>
            <span
              aria-hidden
              style={{
                width: 26, height: 26, borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                background: isCompleted ? 'var(--brand)' : isActive ? 'var(--bg)' : 'var(--surface-raised)',
                color: isCompleted ? '#fff' : isActive ? 'var(--brand-hover)' : 'var(--text-3)',
                border: `1px solid ${isActive || isCompleted ? 'var(--brand)' : 'var(--border)'}`,
                fontWeight: 800, fontSize: '0.74rem', boxShadow: isActive ? 'var(--shadow-brand)' : 'none', transition: 'all 0.2s ease', marginTop: '0.15rem',
              }}
            >
              {isCompleted ? <BadgeCheck size={14} /> : n}
            </span>
            <span>
              <span style={{ display: 'block', fontSize: '0.86rem', fontWeight: isActive ? 800 : 600, color: isActive ? 'var(--text)' : 'var(--text-2)' }}>
                {s.eyebrow}
                {isCompleted && <span className="sr-only"> (done)</span>}
              </span>
              <span style={{ display: 'block', marginTop: '0.15rem', fontSize: '0.74rem', color: isActive ? 'var(--text-2)' : 'var(--text-3)' }}>{STEP_META[s.slug].desc}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}

/**
 * VendorMind Onboard.tsx shell: logo bar, then two columns. Left: "Store setup" card with the numbered
 * step rail and a quick tip (hidden on phones). Right: `children`.
 */
export function OnboardShell({ current, tip, headerRight, children }: { current: number; tip: string; headerRight?: ReactNode; children: ReactNode }) {
  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', display: 'flex', flexDirection: 'column' }}>
      <header style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)', padding: '1rem 1.5rem' }}>
        <div style={{ maxWidth: 980, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          <Link to="/" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
            <img src={markUrl} alt="" style={{ width: 34, height: 22, objectFit: 'contain' }} />
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', color: 'var(--text)' }}>Venddly</span>
          </Link>
          {headerRight}
        </div>
      </header>

      <main className="vd-onb-main" style={{ flex: 1, padding: '3rem 1.5rem' }}>
        <div className="onboard-shell" style={{ maxWidth: 980, margin: '0 auto', display: 'grid', gridTemplateColumns: '0.9fr 1.1fr', gap: '2rem', alignItems: 'start' }}>
          <aside className="card-raised animate-fade-up vd-onb-aside" style={{ padding: '1.5rem', position: 'sticky', top: 24 }}>
            <div className="badge" style={{ background: 'rgba(99,102,241,0.1)', color: '#818CF8', marginBottom: '1rem' }}>
              <Wifi size={13} />
              Store setup
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, lineHeight: 1.15, margin: '0 0 0.75rem' }}>Get your WhatsApp sales agent ready.</h2>
            <p style={{ color: 'var(--text-2)', fontSize: '0.9rem', lineHeight: 1.7, margin: '0 0 1.25rem' }}>
              Link WhatsApp, add your products, set up your AI, and connect Paystack payouts.
            </p>
            <StepRail current={current} />
            <div className="vd-onb-tip">
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.35rem' }}>
                <Sparkles size={14} color="#818CF8" />
                <span style={{ fontSize: '0.76rem', fontWeight: 800, color: '#818CF8', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Quick Tip</span>
              </div>
              <p style={{ fontSize: '0.74rem', color: 'var(--text-2)', margin: 0, lineHeight: 1.6 }}>{tip}</p>
            </div>
          </aside>

          <div style={{ display: 'grid', gap: '1.5rem', minWidth: 0 }}>{children}</div>
        </div>
      </main>
    </div>
  );
}

/** Steps with their own chat preview (or nothing to preview yet) skip the live buyer preview. */
const NO_PREVIEW = new Set(['create-account', 'ai-personality', 'test-ai']);

/**
 * The frame every onboarding step shares, as VendorMind's Onboard.tsx: a top bar with the logo, then a
 * two-column shell. Left: "Store setup" card with the numbered step rail and a quick tip. Right: the step
 * card (Back, corner slot, icon, title, form, buttons), then the live buyer preview where it applies.
 * Phone: the rail card is hidden and a ten-segment progress bar sits in the step card instead.
 */
export function StepFrame({ ctx, title, subtitle, children, primary, secondary, onSubmit }: StepFrameProps) {
  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (onSubmit) onSubmit();
    else primary.onClick?.();
  };
  const meta = STEP_META[ctx.step.slug];

  return (
    <OnboardShell
      current={ctx.number}
      tip={meta.tip}
      headerRight={
        <span className="badge" style={{ background: 'var(--surface-raised)', color: 'var(--text-2)' }}>
          Step {ctx.number} of {ctx.total}
        </span>
      }
    >
            <form onSubmit={handleSubmit} noValidate className="card-raised animate-fade-up-1 vd-onb-card" style={{ padding: '2rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '0.75rem', marginBottom: '1.25rem' }}>
                <Link to={ctx.prevPath} className="btn-ghost" style={{ textDecoration: 'none', padding: '0.4rem 0.8rem' }}>
                  <ArrowLeft size={13} /> Back
                </Link>
                <Corner ctx={ctx} />
              </div>
              <div className="vd-onb-progress" role="progressbar" aria-label="Setup progress" aria-valuemin={1} aria-valuemax={ctx.total} aria-valuenow={ctx.number}>
                {Array.from({ length: ctx.total }, (_, i) => (
                  <span key={i} style={{ height: 4, flex: 1, borderRadius: 999, background: i + 1 <= ctx.number ? 'var(--brand)' : 'var(--surface-raised)', opacity: i + 1 < ctx.number ? 0.55 : 1 }} />
                ))}
              </div>
              <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
                <meta.Icon size={21} color="#818CF8" />
              </div>
              <p style={{ margin: '0 0 0.3rem', fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#818CF8' }}>{ctx.step.eyebrow}</p>
              <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.45rem', fontWeight: 800, margin: '0 0 0.35rem' }}>{title}</h1>
              {subtitle && <p style={{ fontSize: '0.9rem', color: 'var(--text-2)', margin: '0 0 1.5rem', lineHeight: 1.6 }}>{subtitle}</p>}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>{children}</div>
              <div className="vd-onb-footer">
                <FooterButton action={primary} variant="primary" />
                {secondary && <FooterButton action={secondary} variant="ghost" />}
              </div>
            </form>
            {!NO_PREVIEW.has(ctx.step.slug) && (
              <div className="vd-onb-preview animate-fade-up-2">
                <BuyerPreview />
              </div>
            )}
    </OnboardShell>
  );
}

/** Selectable pill used for "What do you sell?" and "How should it sound?" (Badge styling). */
export function ChoiceChips<T extends string>({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="type-label mb-2 text-fg">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <label
            key={o}
            className={cn(
              'type-caption cursor-pointer rounded-full px-2 py-1 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent',
              o === value ? 'bg-accent-subtle text-link' : 'bg-subtle text-fg-secondary',
            )}
          >
            <input type="radio" className="sr-only" checked={o === value} onChange={() => onChange(o)} />
            {o}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

/** Info card used across the steps (surface card, or subtle / accent / success tint). */
export function NoteCard({
  title,
  children,
  tone = 'surface',
}: {
  title?: string;
  children: ReactNode;
  tone?: 'surface' | 'subtle' | 'accent' | 'success';
}) {
  return (
    <div
      className={cn(
        'flex w-full flex-col gap-2 rounded-lg p-4',
        tone === 'surface' && 'border border-line bg-surface',
        tone === 'subtle' && 'bg-subtle',
        tone === 'accent' && 'bg-accent-subtle',
        tone === 'success' && 'gap-1 bg-success-subtle px-4 py-3',
      )}
    >
      {title && <p className={cn('type-subtitle', tone === 'success' ? 'text-success' : 'text-fg')}>{title}</p>}
      <div className="type-body-sm text-fg">{children}</div>
    </div>
  );
}

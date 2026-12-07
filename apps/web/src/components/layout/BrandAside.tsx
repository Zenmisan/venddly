import { Fragment } from 'react';

export const BENEFITS = [
  { title: 'AI sales agent', body: 'Replies 24/7 in your voice' },
  { title: 'Orders and payments', body: 'Paystack checkout in chat' },
  { title: 'You stay in control', body: 'Take over any chat in one tap' },
] as const;

/** The Welcome benefits card (Figma 13:365). */
export function BenefitsCard({ className }: { className?: string }) {
  return (
    <ul className={`flex flex-col gap-3 rounded-lg border border-line bg-surface p-4 ${className ?? ''}`}>
      {BENEFITS.map((b, i) => (
        <Fragment key={b.title}>
          {i > 0 && <li aria-hidden className="h-px bg-line" />}
          <li className="flex flex-col gap-1 py-1">
            <span className="type-label">{b.title}</span>
            <span className="type-body-sm text-fg-secondary">{b.body}</span>
          </li>
        </Fragment>
      ))}
    </ul>
  );
}

/** Desktop side panel for Welcome and Log in: the pitch plus the benefits. */
export function BrandAside() {
  return (
    <div className="flex flex-1 flex-col gap-6">
      <div className="flex flex-col gap-2">
        <p className="type-title">Sell on WhatsApp, on autopilot</p>
        <p className="type-body text-fg-secondary">
          Your AI answers customers, takes orders and collects payment. You step in when it matters.
        </p>
      </div>
      <BenefitsCard className="bg-canvas" />
    </div>
  );
}

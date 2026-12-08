import { Briefcase, LifeBuoy, Mail, ShieldCheck } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Link } from 'react-router';

/** Support addresses in one place. A support WhatsApp number is added once the founder confirms it. */
export const CONTACT = {
  support: 'support@venddly.com',
  sales: 'sales@venddly.com',
} as const;

function Row({ icon: Icon, title, body, href, label }: { icon: LucideIcon; title: string; body: string; href: string; label: string }) {
  return (
    <div className="flex gap-4 rounded-lg border border-line bg-surface p-5">
      <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-link">
        <Icon className="size-5" strokeWidth={1.5} aria-hidden />
      </span>
      <div className="flex min-w-0 flex-col gap-1">
        <p className="type-subtitle">{title}</p>
        <p className="type-body-sm text-fg-secondary">{body}</p>
        <a href={href} className="type-label break-all text-link">
          {label}
        </a>
      </div>
    </div>
  );
}

/** Contact "/contact" (no Figma frame). */
export function ContactPage() {
  return (
    <div className="flex flex-col gap-8 py-6 lg:py-10">
      <div className="flex max-w-2xl flex-col gap-2">
        <p className="type-caption uppercase text-link">Contact</p>
        <h1 className="type-display lg:text-5xl">Talk to the Venddly team</h1>
        <p className="type-body text-fg-secondary">We read every message and reply by email.</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        <Row icon={LifeBuoy} title="Help with your store" body="Setup, WhatsApp linking, orders, payouts or anything that looks wrong. Include your store name." href={`mailto:${CONTACT.support}`} label={CONTACT.support} />
        <Row icon={Briefcase} title="Sales and Enterprise" body="Many numbers, a large team or custom limits." href={`mailto:${CONTACT.sales}`} label={CONTACT.sales} />
        <Row icon={ShieldCheck} title="Privacy and your data" body="Ask for a copy of your data or for it to be deleted. Store owners can also do this in Settings." href={`mailto:${CONTACT.support}?subject=Privacy%20request`} label={CONTACT.support} />
        <Row icon={Mail} title="Payments and refunds" body="Customer payments go through Paystack to the store's bank. Buyers should contact the store first about an order." href={`mailto:${CONTACT.support}?subject=Payments`} label={CONTACT.support} />
      </div>
      <p className="type-body-sm text-fg-secondary">
        Read our <Link to="/terms" className="text-link">Terms</Link> and <Link to="/privacy" className="text-link">Privacy Policy</Link>.
      </p>
    </div>
  );
}

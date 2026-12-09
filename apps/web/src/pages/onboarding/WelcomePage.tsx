import { ArrowRight, MessageCircle, ShieldCheck, Sparkles, Wallet } from 'lucide-react';
import { Link } from 'react-router';
import { BENEFITS } from '../../components/layout/BrandAside';
import { OnboardShell } from '../../features/onboarding/StepFrame';
import { stepPath } from '../../features/onboarding/steps';

const BENEFIT_ICONS = [MessageCircle, Wallet, ShieldCheck];

/**
 * Welcome, before step 1 (Figma 13:365), in VendorMind's Onboard.tsx shell: the step rail shows the
 * whole setup ahead, and the main card pitches Venddly with a sample chat and the three benefits.
 */
export function WelcomePage() {
  return (
    <OnboardShell
      current={0}
      tip="Setup takes about ten minutes. Have your WhatsApp Business phone and your bank details nearby."
      headerRight={
        <Link to="/login" className="btn-ghost" style={{ textDecoration: 'none' }}>
          Log in <ArrowRight size={13} />
        </Link>
      }
    >
      <section className="card-raised animate-fade-up-1 vd-onb-card" style={{ padding: '2rem' }}>
        <div style={{ width: 44, height: 44, borderRadius: 12, background: 'rgba(99,102,241,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: '1rem' }}>
          <Sparkles size={21} color="#818CF8" />
        </div>
        <p style={{ margin: '0 0 0.3rem', fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#818CF8' }}>Merchant setup</p>
        <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.85rem', fontWeight: 800, lineHeight: 1.15, margin: '0 0 0.5rem' }}>Sell on WhatsApp, on autopilot</h1>
        <p style={{ fontSize: '0.92rem', color: 'var(--text-2)', margin: '0 0 1.5rem', lineHeight: 1.65 }}>
          Your AI answers customers, takes orders and collects payment. You step in when it matters.
        </p>

        <div aria-hidden className="card" style={{ padding: '1rem', display: 'grid', gap: '0.6rem', marginBottom: '1.5rem', background: 'var(--bg)' }}>
          <p style={{ margin: 0, fontSize: '0.68rem', fontWeight: 700, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--text-3)' }}>Sample chat</p>
          <div className="conv-bubble from-user" style={{ justifySelf: 'start', maxWidth: '85%' }}>Do you have the black sneakers in size 42?</div>
          <div className="conv-bubble from-ai" style={{ justifySelf: 'end', maxWidth: '85%' }}>Yes, size 42 is in stock at ₦25,000. Want me to send a payment link?</div>
          <div className="conv-bubble from-user" style={{ justifySelf: 'start', maxWidth: '85%' }}>Yes please</div>
        </div>

        <ul style={{ listStyle: 'none', margin: '0 0 1.75rem', padding: 0, display: 'grid', gap: '0.9rem' }}>
          {BENEFITS.map((b, i) => {
            const Icon = BENEFIT_ICONS[i] ?? Sparkles;
            return (
              <li key={b.title} style={{ display: 'flex', gap: '0.75rem', alignItems: 'center' }}>
                <span style={{ width: 32, height: 32, borderRadius: 8, background: 'var(--surface-raised)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Icon size={15} color="#818CF8" />
                </span>
                <span>
                  <span style={{ display: 'block', fontSize: '0.86rem', fontWeight: 700 }}>{b.title}</span>
                  <span style={{ display: 'block', fontSize: '0.76rem', color: 'var(--text-3)' }}>{b.body}</span>
                </span>
              </li>
            );
          })}
        </ul>

        <div className="vd-onb-footer" style={{ marginTop: 0 }}>
          <Link to={stepPath('create-account')} className="btn-primary vd-onb-btn" style={{ textDecoration: 'none', justifyContent: 'center', padding: '0.85rem 1.25rem' }}>
            <ArrowRight size={15} /> Create account
          </Link>
          <Link to="/login" className="btn-ghost vd-onb-btn" style={{ textDecoration: 'none', justifyContent: 'center' }}>
            I already have an account
          </Link>
        </div>
      </section>
    </OnboardShell>
  );
}

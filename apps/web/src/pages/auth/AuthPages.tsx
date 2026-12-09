import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { requestPasswordReset, resetPassword, sendVerificationEmail, verifyEmail } from '../../auth/authClient';
import { ArrowLeft, MessageCircle, ShieldCheck, Sparkles, Wallet } from 'lucide-react';
import markUrl from '../../assets/logo-mark.webp';
import { BENEFITS } from '../../components/layout/BrandAside';
import { Banner } from '../../components/ui/Banner';
import { Button, buttonClass } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { cn } from '../../lib/cn';

const AUTH_BENEFIT_ICONS = [MessageCircle, Wallet, ShieldCheck];

/**
 * Sign-in screens (log in, forgot / reset password, verify email, accept invite) in VendorMind's
 * Onboard.tsx shell: logo bar, a brand card on the left (hidden on phones) and the form card.
 */
export function AuthCard({ eyebrow, title, body, children, footer, onSubmit }: { eyebrow: string; title: string; body?: ReactNode; children?: ReactNode; footer: ReactNode; onSubmit?: (e: FormEvent) => void }) {
  return (
    <div style={{ minHeight: '100dvh', background: 'var(--bg)', display: 'flex', flexDirection: 'column' }}>
      <header style={{ background: 'var(--surface)', borderBottom: '1px solid var(--border)', padding: '1rem 1.5rem' }}>
        <div style={{ maxWidth: 980, margin: '0 auto', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem' }}>
          <Link to="/" aria-label="Venddly home" style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', textDecoration: 'none' }}>
            <img src={markUrl} alt="" style={{ width: 34, height: 22, objectFit: 'contain' }} />
            <span style={{ fontFamily: 'var(--font-display)', fontWeight: 700, fontSize: '1rem', color: 'var(--text)' }}>Venddly</span>
          </Link>
          <Link to="/" className="btn-ghost" style={{ textDecoration: 'none' }}>
            <ArrowLeft size={13} /> Home
          </Link>
        </div>
      </header>
      <main className="vd-onb-main" style={{ flex: 1, padding: '3rem 1.5rem' }}>
        <div className="onboard-shell" style={{ maxWidth: 980, margin: '0 auto', display: 'grid', gridTemplateColumns: '0.9fr 1.1fr', gap: '2rem', alignItems: 'start' }}>
          <aside className="card-raised animate-fade-up vd-onb-aside" style={{ padding: '1.75rem' }}>
            <div className="badge" style={{ background: 'rgba(99,102,241,0.1)', color: '#818CF8', marginBottom: '1rem' }}>
              <Sparkles size={13} /> Venddly for sellers
            </div>
            <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, lineHeight: 1.15, margin: '0 0 0.75rem' }}>Sell on WhatsApp, on autopilot</h2>
            <p style={{ color: 'var(--text-2)', fontSize: '0.9rem', lineHeight: 1.7, margin: '0 0 1.5rem' }}>
              Your AI answers customers, takes orders and collects payment. You step in when it matters.
            </p>
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gap: '1rem' }}>
              {BENEFITS.map((b, i) => {
                const Icon = AUTH_BENEFIT_ICONS[i] ?? Sparkles;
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
          </aside>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              onSubmit?.(e);
            }}
            noValidate
            className="card-raised animate-fade-up-1 vd-onb-card"
            style={{ padding: '2rem' }}
          >
            <p style={{ margin: '0 0 0.3rem', fontSize: '0.72rem', fontWeight: 800, letterSpacing: '0.06em', textTransform: 'uppercase', color: '#818CF8' }}>{eyebrow}</p>
            <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.6rem', fontWeight: 800, margin: '0 0 0.4rem' }}>{title}</h1>
            {body && <p style={{ fontSize: '0.92rem', color: 'var(--text-2)', margin: '0 0 0.5rem', lineHeight: 1.6 }}>{body}</p>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem', marginTop: '1rem' }}>{children}</div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginTop: '1.75rem' }}>{footer}</div>
          </form>
        </div>
      </main>
    </div>
  );
}

const BackToLogin = () => (
  <Link to="/login" className={cn(buttonClass({ variant: 'ghost' }), 'w-full')}>
    Back to log in
  </Link>
);

/** Forgot password: asks for the email and sends a reset link. Always says "check your email" so it never reveals which emails have accounts. */
export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string>();
  const [sending, setSending] = useState(false);
  const [sentTo, setSentTo] = useState<string | null>(null);
  const submit = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter the email you use to log in.');
    setError(undefined);
    setSending(true);
    const r = await requestPasswordReset(email.trim());
    setSending(false);
    if (!r.ok && /network|connection/i.test(r.message)) return setError(r.message);
    setSentTo(email.trim());
  };
  if (sentTo)
    return (
      <AuthCard
        eyebrow="Check your email"
        title="Reset link sent"
        body={
          <>
            If <strong className="text-fg">{sentTo}</strong> has a Venddly account, we sent a link to reset your password. It works for 1 hour. Check your spam folder if you cannot see it.
          </>
        }
        footer={
          <>
            <Button variant="secondary" className="w-full" onClick={() => setSentTo(null)}>
              Use a different email
            </Button>
            <BackToLogin />
          </>
        }
      />
    );
  return (
    <AuthCard
      eyebrow="Forgot password"
      title="Reset your password"
      body="Enter the email you use to log in. We will send you a link to choose a new password."
      onSubmit={() => void submit()}
      footer={
        <>
          <Button type="submit" className="w-full" loading={sending}>
            Send reset link
          </Button>
          <BackToLogin />
        </>
      }
    >
      <Input label="Email" type="email" autoComplete="email" placeholder="cee@example.com" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
    </AuthCard>
  );
}

/** Opened from the reset email: /reset-password?token=... */
export function ResetPasswordPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [errors, setErrors] = useState<{ password?: string; confirm?: string; form?: string }>({});
  const [saving, setSaving] = useState(false);
  const [done, setDone] = useState(false);

  if (!token || params.get('error'))
    return (
      <AuthCard
        eyebrow="Reset password"
        title="This link has expired"
        body="Reset links work once and for 1 hour. Ask for a new one."
        footer={
          <>
            <Link to="/forgot-password" className={cn(buttonClass(), 'w-full')}>
              Send a new link
            </Link>
            <BackToLogin />
          </>
        }
      />
    );
  if (done)
    return (
      <AuthCard
        eyebrow="All set"
        title="Password changed"
        body="Log in with your new password."
        footer={
          <Link to="/login" className={cn(buttonClass(), 'w-full')}>
            Log in
          </Link>
        }
      />
    );
  const submit = async () => {
    const e = {
      password: password.length < 8 ? 'Use at least 8 characters.' : undefined,
      confirm: confirm !== password ? 'The passwords do not match.' : undefined,
    };
    setErrors(e);
    if (e.password || e.confirm) return;
    setSaving(true);
    const r = await resetPassword({ token, newPassword: password });
    setSaving(false);
    if (r.ok) setDone(true);
    else setErrors({ form: r.message });
  };
  return (
    <AuthCard
      eyebrow="Reset password"
      title="Choose a new password"
      onSubmit={() => void submit()}
      footer={
        <>
          <Button type="submit" className="w-full" loading={saving}>
            Save new password
          </Button>
          <BackToLogin />
        </>
      }
    >
      {errors.form && <Banner tone="danger" title={errors.form} body="If the link has expired, ask for a new one." />}
      <Input label="New password" type="password" autoComplete="new-password" value={password} onChange={(e) => setPassword(e.target.value)} error={errors.password} hint="At least 8 characters." />
      <Input label="Type it again" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} error={errors.confirm} />
    </AuthCard>
  );
}

/**
 * Verify email. Three ways in: ?token=... (from the email link), ?verified=1 (after the auth server
 * verified it), or ?email=... (just signed up: check your inbox, with a resend button).
 */
export function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const email = params.get('email');
  const [state, setState] = useState<'checking' | 'verified' | 'failed' | 'waiting'>(params.get('verified') ? 'verified' : token ? 'checking' : 'waiting');
  const [resend, setResend] = useState<'idle' | 'busy' | 'sent' | 'error'>('idle');
  const started = useRef(false);
  useEffect(() => {
    if (!token || started.current) return;
    started.current = true;
    void verifyEmail(token).then((r) => setState(r.ok ? 'verified' : 'failed'));
  }, [token]);

  const resendFooter = email ? (
    <Button
      variant="secondary"
      className="w-full"
      loading={resend === 'busy'}
      disabled={resend === 'sent'}
      onClick={async () => {
        setResend('busy');
        const r = await sendVerificationEmail(email);
        setResend(r.ok ? 'sent' : 'error');
      }}
    >
      {resend === 'sent' ? 'Email sent' : 'Send the email again'}
    </Button>
  ) : null;

  if (state === 'checking') return <AuthCard eyebrow="Verify email" title="Checking your link..." footer={<BackToLogin />} />;
  if (state === 'verified')
    return (
      <AuthCard
        eyebrow="Verify email"
        title="Email confirmed"
        body="Thanks. Your email is verified."
        footer={
          <Link to="/app" className={cn(buttonClass(), 'w-full')}>
            Continue
          </Link>
        }
      />
    );
  if (state === 'failed')
    return (
      <AuthCard
        eyebrow="Verify email"
        title="This link has expired"
        body="Verification links work once. Log in and we will send you a new one."
        footer={
          <Link to="/login" className={cn(buttonClass(), 'w-full')}>
            Log in
          </Link>
        }
      />
    );
  return (
    <AuthCard
      eyebrow="Verify email"
      title="Check your email"
      body={
        email ? (
          <>
            We sent a link to <strong className="text-fg">{email}</strong>. Tap it to confirm your email.
          </>
        ) : (
          'We sent you a link. Tap it to confirm your email.'
        )
      }
      footer={
        <>
          {resendFooter}
          <BackToLogin />
        </>
      }
    >
      {resend === 'error' && <Banner tone="danger" title="We could not send the email. Try again in a minute." />}
    </AuthCard>
  );
}

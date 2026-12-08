import { type FormEvent, type ReactNode, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router';
import { requestPasswordReset, resetPassword, sendVerificationEmail, verifyEmail } from '../../auth/authClient';
import { Logo } from '../../components/brand/Logo';
import { BrandAside } from '../../components/layout/BrandAside';
import { SplitShell } from '../../components/layout/SplitShell';
import { Banner } from '../../components/ui/Banner';
import { Button, buttonClass } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { cn } from '../../lib/cn';

/** Same shell as Log in (no Figma frames for these screens). */
export function AuthCard({ eyebrow, title, body, children, footer, onSubmit }: { eyebrow: string; title: string; body?: ReactNode; children?: ReactNode; footer: ReactNode; onSubmit?: (e: FormEvent) => void }) {
  return (
    <SplitShell aside={<BrandAside />}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSubmit?.(e);
        }}
        noValidate
        className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-canvas sm:border-x sm:border-line lg:min-h-0 lg:max-w-[440px] lg:rounded-lg lg:border lg:bg-surface"
      >
        <main className="flex flex-1 flex-col gap-4 px-6 py-12 lg:px-8 lg:pb-4 lg:pt-8">
          <div className="lg:hidden">
            <Logo />
          </div>
          <p className="type-caption uppercase text-link">{eyebrow}</p>
          <h1 className="type-display">{title}</h1>
          {body && <p className="type-body text-fg-secondary">{body}</p>}
          {children}
        </main>
        <footer className="sticky bottom-0 flex flex-col gap-1 border-t border-line bg-surface px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:static lg:rounded-b-lg lg:border-0 lg:px-8 lg:pb-8 lg:pt-2">
          {footer}
        </footer>
      </form>
    </SplitShell>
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

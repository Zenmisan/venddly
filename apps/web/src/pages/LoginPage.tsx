import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { signInWithEmail } from '../auth/authClient';
import { safeNext } from '../lib/safeNext';
import { Logo } from '../components/brand/Logo';
import { BrandAside } from '../components/layout/BrandAside';
import { SplitShell } from '../components/layout/SplitShell';
import { Banner } from '../components/ui/Banner';
import { Button, buttonClass } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { cn } from '../lib/cn';

/**
 * Log in. No Figma screen yet, so it uses the onboarding Welcome layout and the design system parts.
 * After signing in, /app loads /me: merchants without a store are sent on to onboarding.
 */
export function LoginPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  // After "You were signed out", return to the same screen (only inside the app).
  const afterLogin = safeNext(params.get('next')) ?? '/app';
  const queryClient = useQueryClient();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string>();
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password) {
      setError('Enter your email and password.');
      return;
    }
    setSubmitting(true);
    setError(undefined);
    const result = await signInWithEmail({ email: email.trim(), password });
    setSubmitting(false);
    if (!result.ok) {
      setError(result.message);
      return;
    }
    // Forget anything cached for a previous (or no) session.
    queryClient.clear();
    navigate(afterLogin, { replace: true });
  };

  return (
    <SplitShell aside={<BrandAside />}>
    <form
      onSubmit={submit}
      noValidate
      className="mx-auto flex min-h-dvh w-full max-w-[480px] flex-col bg-canvas sm:border-x sm:border-line lg:min-h-0 lg:max-w-[440px] lg:rounded-lg lg:border lg:bg-surface"
    >
      <main className="flex flex-1 flex-col gap-4 px-6 py-12 lg:px-8 lg:pb-4 lg:pt-8">
        <div className="lg:hidden">
          <Logo />
        </div>
        <p className="type-caption uppercase text-link">Welcome back</p>
        <h1 className="type-display">Log in to your store</h1>
        {error && <Banner tone="danger" title={error} />}
        <Input label="Email" type="email" autoComplete="email" placeholder="cee@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
        <Input label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
        <Link to="/forgot-password" className="type-label self-start text-link underline-offset-2 hover:underline">
          Forgot your password?
        </Link>
      </main>
      <footer className="sticky bottom-0 flex flex-col gap-1 border-t border-line bg-surface px-6 py-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:static lg:rounded-b-lg lg:border-0 lg:px-8 lg:pb-8 lg:pt-2">
        <Button type="submit" className="w-full" loading={submitting}>
          Log in
        </Button>
        <Link to={afterLogin.startsWith('/invite/') ? `/onboarding/create-account?next=${encodeURIComponent(afterLogin)}` : '/onboarding/welcome'} className={cn(buttonClass({ variant: 'ghost' }), 'w-full')}>
          Create an account
        </Link>
      </footer>
    </form>
    </SplitShell>
  );
}

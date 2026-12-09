import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import { signInWithEmail } from '../auth/authClient';
import { safeNext } from '../lib/safeNext';
import { AuthCard } from './auth/AuthPages';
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

  const submit = async () => {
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
    <AuthCard
      eyebrow="Welcome back"
      title="Log in to your store"
      onSubmit={() => void submit()}
      footer={
        <>
          <Button type="submit" className="w-full" loading={submitting}>
            Log in
          </Button>
          <Link to={afterLogin.startsWith('/invite/') ? `/onboarding/create-account?next=${encodeURIComponent(afterLogin)}` : '/onboarding/welcome'} className={cn(buttonClass({ variant: 'ghost' }), 'w-full')}>
            Create an account
          </Link>
        </>
      }
    >
      {error && <Banner tone="danger" title={error} />}
      <Input label="Email" type="email" autoComplete="email" placeholder="cee@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
      <Input label="Password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} />
      <Link to="/forgot-password" style={{ alignSelf: 'flex-start', color: '#818CF8', fontSize: '0.85rem', fontWeight: 700, textDecoration: 'none' }}>
        Forgot your password?
      </Link>
    </AuthCard>
  );
}

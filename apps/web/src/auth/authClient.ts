import { createAuthClient } from '@neon/neon-js/auth';
import { BetterAuthReactAdapter } from '@neon/neon-js/auth/react/adapters';
import { API_MODE } from '../api';
import { type AuthErrorLike, authErrorMessage } from './authErrors';

/**
 * Neon Auth (Better Auth) client. It talks to apps/api's /api/auth relay, which forwards to
 * NEON_AUTH_BASE_URL, so the session cookie is first-party on the app's own origin and the API
 * can read it on every /api/v1 call. In mock mode nothing leaves the browser.
 */
/** VITE_NEON_AUTH_URL overrides the base URL. Leave it unset in dev so the relay keeps the cookie first-party. */
const AUTH_URL = (import.meta.env.VITE_NEON_AUTH_URL as string | undefined) || `${window.location.origin}/api/auth`;

const client =
  API_MODE === 'live' ? createAuthClient(AUTH_URL, { adapter: BetterAuthReactAdapter() }) : null;

export type AuthResult = { ok: true } | { ok: false; message: string };

async function run(call: () => Promise<{ error?: AuthErrorLike | null } | undefined>): Promise<AuthResult> {
  try {
    const res = await call();
    return res?.error ? { ok: false, message: authErrorMessage(res.error) } : { ok: true };
  } catch {
    return { ok: false, message: authErrorMessage({}) };
  }
}

export function signUpWithEmail(input: { name: string; email: string; password: string }): Promise<AuthResult> {
  if (!client) return Promise.resolve({ ok: true });
  return run(() => client.signUp.email(input) as Promise<{ error?: AuthErrorLike | null }>);
}

export function signInWithEmail(input: { email: string; password: string }): Promise<AuthResult> {
  if (!client) return Promise.resolve({ ok: true });
  return run(() => client.signIn.email(input) as Promise<{ error?: AuthErrorLike | null }>);
}

export function signOut(): Promise<AuthResult> {
  if (!client) return Promise.resolve({ ok: true });
  return run(() => client.signOut() as Promise<{ error?: AuthErrorLike | null }>);
}

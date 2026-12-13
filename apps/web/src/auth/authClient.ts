import { createAuthClient } from '@neon/neon-js/auth';
import { BetterAuthReactAdapter } from '@neon/neon-js/auth/react/adapters';
import { API_MODE } from '../api';
import { API_BASE } from '../api/baseUrl';
import { appStatus } from '../state/appStatus';
import { type AuthErrorLike, authErrorMessage } from './authErrors';

/**
 * Neon Auth (Better Auth) client. It talks to apps/api's /api/auth relay, which forwards to
 * NEON_AUTH_BASE_URL, so the session cookie is first-party on the app's own origin and the API
 * can read it on every /api/v1 call. In mock mode nothing leaves the browser.
 */
/** VITE_NEON_AUTH_URL overrides the base URL; otherwise the API's relay (VITE_API_BASE_URL, or this origin in dev). */
const AUTH_URL =
  (import.meta.env.VITE_NEON_AUTH_URL as string | undefined) || `${API_BASE || window.location.origin}/api/auth`;

const client =
  API_MODE === 'live' ? createAuthClient(AUTH_URL, { adapter: BetterAuthReactAdapter() }) : null;

export type AuthResult = { ok: true } | { ok: false; message: string };

async function run(call: () => Promise<{ error?: AuthErrorLike | null } | undefined>): Promise<AuthResult> {
  try {
    const res = await call();
    return res?.error ? { ok: false, message: authErrorMessage(res.error) } : { ok: true };
  } catch (e) {
    console.warn('[venddly auth] request failed before an answer came back', e);
    return { ok: false, message: authErrorMessage({}) };
  }
}

/** A fresh session clears any "signed out" state left by earlier 401s (e.g. from the invite page). */
const fresh = (r: AuthResult) => (r.ok && appStatus.reset(), r);

export function signUpWithEmail(input: { name: string; email: string; password: string }): Promise<AuthResult> {
  if (!client) return Promise.resolve({ ok: true });
  return run(() => client.signUp.email(input) as Promise<{ error?: AuthErrorLike | null }>).then(fresh);
}

export function signInWithEmail(input: { email: string; password: string }): Promise<AuthResult> {
  if (!client) return Promise.resolve({ ok: true });
  return run(() => client.signIn.email(input) as Promise<{ error?: AuthErrorLike | null }>).then(fresh);
}

export function signOut(): Promise<AuthResult> {
  if (!client) return Promise.resolve({ ok: true });
  return run(() => client.signOut() as Promise<{ error?: AuthErrorLike | null }>);
}

type AnyCall = (input: unknown) => Promise<{ error?: AuthErrorLike | null }>;
const call = (name: 'requestPasswordReset' | 'resetPassword' | 'sendVerificationEmail' | 'verifyEmail') =>
  (client as unknown as Record<string, AnyCall>)[name]!;

/** Emails a reset link that opens /reset-password?token=... on this site. */
export function requestPasswordReset(email: string): Promise<AuthResult> {
  if (!client) return Promise.resolve({ ok: true });
  return run(() => call('requestPasswordReset')({ email, redirectTo: `${window.location.origin}/reset-password` }));
}

export function resetPassword(input: { token: string; newPassword: string }): Promise<AuthResult> {
  if (!client) return Promise.resolve({ ok: true });
  return run(() => call('resetPassword')(input));
}

export function sendVerificationEmail(email: string): Promise<AuthResult> {
  if (!client) return Promise.resolve({ ok: true });
  return run(() => call('sendVerificationEmail')({ email, callbackURL: `${window.location.origin}/verify-email?verified=1` }));
}

export function verifyEmail(token: string): Promise<AuthResult> {
  if (!client) return Promise.resolve({ ok: true });
  return run(() => call('verifyEmail')({ query: { token } }));
}

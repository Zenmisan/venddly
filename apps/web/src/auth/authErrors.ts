/** Better Auth error shape, as returned by the Neon Auth client ({ data, error }). */
export interface AuthErrorLike {
  code?: string;
  status?: number;
  message?: string;
}

const BY_CODE: Record<string, string> = {
  USER_ALREADY_EXISTS: 'An account with this email already exists. Log in instead.',
  USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL: 'An account with this email already exists. Log in instead.',
  INVALID_EMAIL_OR_PASSWORD: 'That email and password do not match. Try again.',
  INVALID_EMAIL: 'Enter a valid email address.',
  INVALID_PASSWORD: 'That email and password do not match. Try again.',
  PASSWORD_TOO_SHORT: 'Use at least 8 characters.',
  PASSWORD_TOO_LONG: 'That password is too long. Use 128 characters or fewer.',
  EMAIL_NOT_VERIFIED: 'Check your inbox and confirm your email, then log in.',
};

/** Turns an auth error into words a merchant can act on. Server text is never shown. */
export function authErrorMessage(error: AuthErrorLike): string {
  if (error.code && BY_CODE[error.code]) return BY_CODE[error.code]!;
  if (error.status === 429) return 'Too many tries. Wait a minute and try again.';
  // Unmapped: log what came back so it can be debugged from the console, but never show server text.
  if (typeof console !== 'undefined') console.warn('[venddly auth]', { code: error.code, status: error.status, message: error.message });
  if (error.status) {
    const ref = /^[A-Z0-9_]{2,60}$/.test(error.code ?? '') ? error.code : `HTTP ${error.status}`;
    return `Sign-in did not work this time. Try again in a minute. (Ref: ${ref})`;
  }
  return 'We could not reach the sign-in service. Check your connection and try again.';
}

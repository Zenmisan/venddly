import { describe, expect, test } from 'bun:test';
import { authErrorMessage } from './authErrors';

describe('authErrorMessage: plain words, never raw codes', () => {
  test('known Better Auth codes', () => {
    expect(authErrorMessage({ code: 'USER_ALREADY_EXISTS', status: 422 })).toBe(
      'An account with this email already exists. Log in instead.',
    );
    expect(authErrorMessage({ code: 'INVALID_EMAIL_OR_PASSWORD', status: 401 })).toBe('That email and password do not match. Try again.');
    expect(authErrorMessage({ code: 'PASSWORD_TOO_SHORT', status: 400 })).toBe('Use at least 8 characters.');
    expect(authErrorMessage({ code: 'EMAIL_NOT_VERIFIED', status: 403 })).toBe('Check your inbox and confirm your email, then log in.');
  });

  test('rate limiting', () => {
    expect(authErrorMessage({ status: 429 })).toBe('Too many tries. Wait a minute and try again.');
  });

  test('anything else gets the generic message, not the server text', () => {
    const msg = authErrorMessage({ code: 'SOMETHING_ODD', status: 500, message: 'prisma exploded at line 4' });
    expect(msg).not.toContain('prisma');
    expect(msg).toBe('Sign-in did not work this time. Try again in a minute. (Ref: SOMETHING_ODD)');
  });

  test('an answer with no usable code shows the HTTP status as the reference', () => {
    expect(authErrorMessage({ status: 502, code: 'bad code with spaces' })).toBe('Sign-in did not work this time. Try again in a minute. (Ref: HTTP 502)');
  });

  test('no answer at all is a connection problem', () => {
    expect(authErrorMessage({})).toBe('We could not reach the sign-in service. Check your connection and try again.');
  });
});

import { expect, test } from 'bun:test';
import { protectedBadge } from './protectedModel';

test('contacts protected at sign-up or from the phone read Personal, others Ignore list (Figma 31:4367)', () => {
  expect(protectedBadge('ONBOARDING')).toEqual({ label: 'Personal', tone: 'accent' });
  expect(protectedBadge('MOBILE_CONTACTS')).toEqual({ label: 'Personal', tone: 'accent' });
  expect(protectedBadge('INBOX')).toEqual({ label: 'Ignore list', tone: 'neutral' });
  expect(protectedBadge('MANUAL')).toEqual({ label: 'Ignore list', tone: 'neutral' });
});

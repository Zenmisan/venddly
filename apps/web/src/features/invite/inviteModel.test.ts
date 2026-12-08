import { expect, test } from 'bun:test';
import { ApiError } from '../../api/client';
import { inviteProblem } from './inviteModel';

test('explains each way accepting an invite can fail', () => {
  expect(inviteProblem(new ApiError(404, 'NOT_FOUND', 'x')).kind).toBe('gone');
  expect(inviteProblem(new ApiError(410, 'INVITE_EXPIRED', 'x')).kind).toBe('gone');
  expect(inviteProblem(new ApiError(403, 'INVITE_EMAIL_MISMATCH', 'x')).kind).toBe('wrong-account');
  expect(inviteProblem(new ApiError(409, 'ALREADY_MEMBER', 'x')).kind).toBe('already-member');
  expect(inviteProblem(new ApiError(500, 'INTERNAL', 'x')).kind).toBe('retry');
  expect(inviteProblem(new Error('offline')).kind).toBe('retry');
});

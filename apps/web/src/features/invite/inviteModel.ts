import { ApiError } from '../../api/client';

export type InviteProblem = { kind: 'gone' | 'wrong-account' | 'already-member' | 'retry'; title: string; body: string };

/** What to tell an invited teammate when POST /invites/:id/accept fails. */
export function inviteProblem(e: unknown): InviteProblem {
  if (e instanceof ApiError) {
    if (e.status === 404 || e.status === 410 || e.code === 'INVITE_EXPIRED')
      return { kind: 'gone', title: 'This invite has expired', body: 'Ask the store owner to send you a new invite.' };
    if (e.code === 'INVITE_EMAIL_MISMATCH' || e.status === 403)
      return { kind: 'wrong-account', title: 'This invite is for a different email', body: 'Log in with the email the invite was sent to.' };
    if (e.code === 'ALREADY_MEMBER' || e.status === 409)
      return { kind: 'already-member', title: 'You are already on this team', body: 'Open the app to start working.' };
  }
  return { kind: 'retry', title: 'Something went wrong', body: 'We could not accept the invite. Try again.' };
}

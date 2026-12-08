import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { api } from '../../api';
import { getMe, queryKeys } from '../../api/endpoints';
import { acceptInvite } from '../../api/invites';
import { signOut } from '../../auth/authClient';
import { Banner } from '../../components/ui/Banner';
import { Button, buttonClass } from '../../components/ui/Button';
import { Skeleton } from '../../components/ui/Skeleton';
import { inviteProblem } from '../../features/invite/inviteModel';
import { copy } from '../../copy/en';
import { cn } from '../../lib/cn';
import { rememberStore } from '../../state/StoreContext';
import { AuthCard } from './AuthPages';

/** Accept team invite "/invite/:inviteId" (no Figma frame). The invite email links here. */
export function AcceptInvitePage() {
  const { inviteId = '' } = useParams();
  const here = `/invite/${encodeURIComponent(inviteId)}`;
  const qc = useQueryClient();
  const navigate = useNavigate();
  const me = useQuery({ queryKey: queryKeys.me, queryFn: () => getMe(api), retry: false });
  const accept = useMutation({ mutationFn: () => acceptInvite(api, inviteId) });
  const [switching, setSwitching] = useState(false);

  const open = async (storeId?: string) => {
    if (storeId) rememberStore(storeId);
    await qc.invalidateQueries({ queryKey: queryKeys.me });
    navigate('/app', { replace: true });
  };

  if (me.isPending) {
    return (
      <AuthCard eyebrow="Team invite" title="Checking your invite" footer={null}>
        <Skeleton className="h-12" />
      </AuthCard>
    );
  }

  if (me.isError || !me.data) {
    return (
      <AuthCard
        eyebrow="Team invite"
        title="You have been invited to a store on Venddly"
        body="Log in or create an account with the email the invite was sent to. Then you can accept it."
        footer={
          <>
            <Link to={`/login?next=${encodeURIComponent(here)}`} className={cn(buttonClass(), 'w-full')}>
              Log in to accept
            </Link>
            <Link to={`/onboarding/create-account?next=${encodeURIComponent(here)}`} className={cn(buttonClass({ variant: 'ghost' }), 'w-full')}>
              Create an account
            </Link>
          </>
        }
      />
    );
  }

  if (accept.isSuccess) {
    const r = accept.data;
    return (
      <AuthCard
        eyebrow="You are in"
        title={`Welcome to ${r.storeName}`}
        body={`You joined as ${copy.roles[r.role]}. You can reply to chats and work on orders right away.`}
        footer={
          <Button className="w-full" onClick={() => void open(r.storeId)}>
            Open the store
          </Button>
        }
      />
    );
  }

  const problem = accept.isError ? inviteProblem(accept.error) : null;
  const wrongAccount = problem?.kind === 'wrong-account';
  return (
    <AuthCard
      eyebrow="Team invite"
      title="Join the store team"
      body={
        <>
          You are logged in as <strong className="text-fg">{me.data.user.email}</strong>. Accept to join the store that invited you.
        </>
      }
      footer={
        problem?.kind === 'already-member' ? (
          <Button className="w-full" onClick={() => void open()}>
            Open the app
          </Button>
        ) : wrongAccount ? (
          <Button
            className="w-full"
            loading={switching}
            onClick={async () => {
              setSwitching(true);
              await signOut();
              qc.clear();
              navigate(`/login?next=${encodeURIComponent(here)}`, { replace: true });
            }}
          >
            Log in with another email
          </Button>
        ) : (
          <>
            <Button className="w-full" loading={accept.isPending} disabled={problem?.kind === 'gone'} onClick={() => accept.mutate()}>
              Accept invite
            </Button>
            <Link to="/app" className={cn(buttonClass({ variant: 'ghost' }), 'w-full')}>
              Not now
            </Link>
          </>
        )
      }
    >
      {problem && <Banner tone={problem.kind === 'already-member' ? 'info' : 'danger'} title={problem.title} body={problem.body} />}
    </AuthCard>
  );
}

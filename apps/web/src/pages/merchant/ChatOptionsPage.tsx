import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router';
import { Banner } from '../../components/ui/Banner';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { customerName } from '../../features/inbox/inboxModel';
import { useConversation, useInboxActions } from '../../features/inbox/useInboxData';

/**
 * Figma "Venddly Mobile · Inbox · Chat options" (29:1373). "Block number" is left out until the
 * API has an endpoint for it (api_requests #17).
 */
export function ChatOptionsPage() {
  const { conversationId = '' } = useParams();
  const navigate = useNavigate();
  const { data } = useConversation(conversationId);
  const actions = useInboxActions(conversationId);
  const [error, setError] = useState<string>();
  const [done, setDone] = useState<string>();
  const name = data ? customerName(data.conversation) : '';
  const back = `/app/inbox/${conversationId}`;

  const run = async (fn: () => Promise<unknown>, message: string, leave?: string) => {
    setError(undefined);
    try {
      await fn();
      if (leave) navigate(leave, { replace: true });
      else setDone(message);
    } catch {
      setError('That did not go through. Check your connection and try again.');
    }
  };

  const options = [
    {
      title: 'Mark as personal',
      body: 'The AI stays out of this chat.',
      onClick: () => run(() => actions.markPersonal.mutateAsync(), '', '/app/inbox'),
      busy: actions.markPersonal.isPending,
    },
    {
      title: 'Add to ignore list',
      body: 'The AI never replies to this number.',
      onClick: () =>
        data?.conversation.customer.phoneNumber
          ? run(
              () => actions.ignore.mutateAsync({ phoneNumber: data.conversation.customer.phoneNumber!, ...(data.conversation.customer.name ? { displayName: data.conversation.customer.name } : {}) }),
              `${name} is on your ignore list.`,
            )
          : Promise.resolve(setError('This chat has no phone number to add.')),
      busy: actions.ignore.isPending,
    },
    {
      title: 'Pause AI for this chat',
      body: 'You can resume it at any time.',
      onClick: () => run(() => actions.takeOver.mutateAsync(), '', back),
      busy: actions.takeOver.isPending,
    },
  ];

  return (
    <div className="mx-auto flex w-full max-w-[560px] flex-col gap-4">
      <header className="flex items-center gap-3">
        <Link to={back} aria-label="Back to chat" className="flex size-11 items-center justify-center rounded-full bg-subtle">
          <ArrowLeft className="size-5" strokeWidth={1.5} />
        </Link>
        <p className="type-subtitle">Chat options</p>
      </header>
      <div className="flex flex-col gap-1">
        <h1 className="type-display">{name}</h1>
        <p className="type-body-sm text-fg-secondary">Choose when the AI should reply to this customer.</p>
      </div>
      {error && <Banner tone="danger" title={error} />}
      {done && <p className="type-label rounded-lg bg-success-subtle p-4 text-success" role="status">{done}</p>}
      <Card className="flex flex-col">
        {options.map((o, i) => (
          <div key={o.title} className={i > 0 ? 'flex items-center gap-3 border-t border-line py-3' : 'flex items-center gap-3 pb-3'}>
            <div className="flex min-w-0 flex-1 flex-col gap-1">
              <p className="type-label">{o.title}</p>
              <p className="type-body-sm text-fg-secondary">{o.body}</p>
            </div>
            <Button variant="ghost" size="sm" loading={o.busy} onClick={() => void o.onClick()}>
              Choose
            </Button>
          </div>
        ))}
      </Card>
    </div>
  );
}

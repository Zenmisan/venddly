import { Fragment, useState } from 'react';
import { Badge } from '../../components/ui/Badge';
import { Banner } from '../../components/ui/Banner';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { normalizeNigerianPhone } from '../onboarding/validate';
import { protectedBadge } from './protectedModel';
import { displayPhone, useIgnored, useSynced, useWhatsAppActions } from './useWhatsAppSettings';

const ERROR = 'That did not go through. Check your connection and try again.';

/** Protected chats list: Figma 31:4367 (phone) and the left card of 31:5256 (web). */
export function ProtectedChats({ addButton = 'inline' }: { addButton?: 'inline' | 'primary' }) {
  const [q, setQ] = useState('');
  const [adding, setAdding] = useState(false);
  const [error, setError] = useState<string>();
  const { data, isPending } = useIgnored(q.trim());
  const actions = useWhatsAppActions();
  const items = data?.items ?? [];

  const remove = async (id: string) => {
    setError(undefined);
    try {
      await actions.remove.mutateAsync(id);
    } catch {
      setError(ERROR);
    }
  };

  return (
    <div className="flex flex-col gap-3">
      {error && <Banner tone="danger" title={error} />}
      <Input label="Search contacts" placeholder="Enter a name or number" value={q} onChange={(e) => setQ(e.target.value)} type="search" />
      {isPending ? (
        <p className="type-body-sm text-fg-secondary">Loading...</p>
      ) : items.length === 0 ? (
        <p className="type-body-sm border-t border-line pt-3 text-fg-secondary">
          {q ? 'No protected contact matches.' : 'No protected chats yet. Add family, friends and suppliers so the AI stays out.'}
        </p>
      ) : (
        <ul className="flex flex-col">
          {items.map((c) => {
            const b = protectedBadge(c.source);
            return (
              <Fragment key={c.id}>
                <li className="flex items-center gap-3 border-t border-line py-3">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="type-body-sm truncate">{c.displayName ?? displayPhone(c.phoneNumber)}</span>
                    {c.displayName && <span className="type-caption text-fg-secondary">{displayPhone(c.phoneNumber)}</span>}
                  </span>
                  <Badge tone={b.tone}>{b.label}</Badge>
                  <Button variant="ghost" size="sm" onClick={() => void remove(c.id)} aria-label={`Remove ${c.displayName ?? c.phoneNumber}`}>
                    Remove
                  </Button>
                </li>
              </Fragment>
            );
          })}
        </ul>
      )}
      {adding ? (
        <AddContact onDone={() => setAdding(false)} />
      ) : (
        <Button variant={addButton === 'primary' ? 'primary' : 'secondary'} className={addButton === 'primary' ? 'w-full' : 'self-start'} onClick={() => setAdding(true)}>
          Add a contact
        </Button>
      )}
    </div>
  );
}

/** Pick from synced contacts, or type a number that is not synced. */
function AddContact({ onDone }: { onDone: () => void }) {
  const [q, setQ] = useState('');
  const [number, setNumber] = useState('');
  const [numberError, setNumberError] = useState<string>();
  const [error, setError] = useState<string>();
  const synced = useSynced(q.trim(), true);
  const actions = useWhatsAppActions();
  const candidates = (synced.data?.items ?? []).filter((c) => !c.isIgnored && c.phoneNumber).slice(0, 8);

  const add = async (c: { phoneNumber: string; displayName?: string }) => {
    setError(undefined);
    try {
      await actions.add.mutateAsync(c);
    } catch {
      setError(ERROR);
    }
  };
  const addNumber = async () => {
    const n = normalizeNigerianPhone(number);
    if (!n) return setNumberError('Enter a Nigerian mobile number, like 0803 000 0000.');
    setNumberError(undefined);
    await add({ phoneNumber: n });
    setNumber('');
  };

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-line bg-subtle p-4">
      <div className="flex items-center justify-between">
        <p className="type-subtitle">Add a contact</p>
        <Button variant="ghost" size="sm" onClick={onDone}>
          Done
        </Button>
      </div>
      {error && <Banner tone="danger" title={error} />}
      <Input label="From your WhatsApp contacts" type="search" placeholder="Search a name" value={q} onChange={(e) => setQ(e.target.value)} />
      {candidates.length > 0 ? (
        <ul className="flex flex-col">
          {candidates.map((c) => (
            <li key={c.id} className="flex items-center gap-3 border-t border-line py-2">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="type-body-sm truncate">{c.displayName ?? displayPhone(c.phoneNumber)}</span>
                <span className="type-caption text-fg-secondary">{displayPhone(c.phoneNumber)}</span>
              </span>
              <Button variant="secondary" size="sm" onClick={() => void add({ phoneNumber: c.phoneNumber!, ...(c.displayName ? { displayName: c.displayName } : {}) })}>
                Protect
              </Button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="type-body-sm text-fg-secondary">{synced.isPending ? 'Loading contacts...' : 'No unprotected contacts match.'}</p>
      )}
      <div className="flex items-end gap-2 border-t border-line pt-3">
        <div className="flex-1">
          <Input label="Or enter a number" type="tel" inputMode="tel" placeholder="0803 000 0000" value={number} error={numberError} onChange={(e) => setNumber(e.target.value)} />
        </div>
        <Button variant="secondary" onClick={() => void addNumber()} loading={actions.add.isPending}>
          Add
        </Button>
      </div>
    </div>
  );
}

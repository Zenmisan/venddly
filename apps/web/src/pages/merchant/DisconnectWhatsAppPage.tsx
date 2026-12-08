import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { Banner } from '../../components/ui/Banner';
import { Button } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { displayPhone, useWhatsAppActions, useWhatsAppStatus } from '../../features/whatsapp/useWhatsAppSettings';

/** Figma "Disconnect WhatsApp" (31:4330). Calls POST /whatsapp/reset. */
export function DisconnectWhatsAppPage() {
  const navigate = useNavigate();
  const { data } = useWhatsAppStatus();
  const actions = useWhatsAppActions();
  const [error, setError] = useState<string>();
  const back = '/app/settings/whatsapp';

  const disconnect = async () => {
    setError(undefined);
    try {
      await actions.reset.mutateAsync();
      navigate(back, { replace: true });
    } catch {
      setError('That did not go through. Check your connection and try again.');
    }
  };

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3 lg:border-0 lg:bg-transparent lg:px-0">
        <Link to={back} aria-label="Back" className="flex size-11 items-center justify-center rounded-full bg-subtle">
          <ArrowLeft className="size-5" strokeWidth={1.5} />
        </Link>
        <p className="type-title">WhatsApp</p>
      </header>
      <div className="flex flex-1 flex-col gap-4 p-4 lg:px-0">
        <h1 className="type-display">Disconnect WhatsApp?</h1>
        {error && <Banner tone="danger" title={error} />}
        <div className="flex flex-col gap-2 rounded-lg bg-danger-subtle p-4">
          <p className="type-caption uppercase text-danger">Disconnect</p>
          <p className="type-subtitle">New WhatsApp replies will stop</p>
          <p className="type-body-sm text-fg-secondary">Venddly won't be able to receive or answer new chats until you reconnect this number.</p>
        </div>
        <Card className="flex flex-col gap-1">
          <p className="type-body-sm">{displayPhone(data?.phoneNumber) || 'Your WhatsApp number'}</p>
          <p className="type-body-sm text-fg-secondary">WhatsApp companion device</p>
        </Card>
      </div>
      <footer className="sticky bottom-0 flex flex-col gap-2 border-t border-line bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:static lg:flex-row lg:border-0 lg:bg-transparent lg:px-0">
        <Button variant="danger" className="w-full lg:w-auto" loading={actions.reset.isPending} onClick={() => void disconnect()}>
          Disconnect WhatsApp
        </Button>
        <Link to={back} className="type-button flex min-h-12 items-center justify-center px-6 text-accent">
          Keep connected
        </Link>
      </footer>
    </div>
  );
}

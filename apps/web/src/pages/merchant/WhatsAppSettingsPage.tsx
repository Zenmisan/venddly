import { ArrowLeft } from 'lucide-react';
import { Link } from 'react-router';
import { Badge } from '../../components/ui/Badge';
import { buttonClass } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { ProtectedChats } from '../../features/whatsapp/ProtectedChats';
import { displayPhone, useWhatsAppStatus } from '../../features/whatsapp/useWhatsAppSettings';
import { cn } from '../../lib/cn';

function BackBar({ to, label }: { to: string; label: string }) {
  return (
    <header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3 lg:hidden">
      <Link to={to} aria-label="Back" className="flex size-11 items-center justify-center rounded-full bg-subtle">
        <ArrowLeft className="size-5" strokeWidth={1.5} />
      </Link>
      <p className="type-title">{label}</p>
    </header>
  );
}

function ConnectionCard() {
  const { data } = useWhatsAppStatus();
  const connected = data?.status === 'CONNECTED';
  const pairing = data?.status === 'PAIRING';
  return (
    <div className={cn('flex flex-col gap-2 rounded-lg p-4 lg:p-5', connected ? 'bg-accent-subtle' : 'bg-warning-subtle')}>
      <span>
        <Badge tone={connected ? 'accent' : 'warning'}>{connected ? 'Connected' : pairing ? 'Linking' : 'Disconnected'}</Badge>
      </span>
      <p className="type-title">{data?.phoneNumber ? displayPhone(data.phoneNumber) : 'No number linked'}</p>
      <p className="type-body-sm text-fg-secondary">
        {connected ? 'Linked as a companion device' : 'Venddly cannot receive or answer new chats until you link WhatsApp again.'}
      </p>
      <div className="hidden flex-col items-start gap-1 pt-2 lg:flex">
        <Link to="/app/settings/whatsapp/relink" className={buttonClass({ variant: 'secondary' })}>
          {connected ? 'Relink WhatsApp' : 'Reconnect WhatsApp'}
        </Link>
        {connected && (
          <Link to="/app/settings/whatsapp/disconnect" className={buttonClass({ variant: 'ghost' })}>
            Disconnect
          </Link>
        )}
      </div>
    </div>
  );
}

const PROTECT_NOTE = 'Contact sync uses names and phone numbers to help the AI stay out of personal chats. It does not read the messages in those chats.';

/** Figma "WhatsApp connection" (31:4256) on phone; "WhatsApp and protected chats" (31:5256) on desktop. */
export function WhatsAppSettingsPage() {
  const { data } = useWhatsAppStatus();
  const connected = data?.status === 'CONNECTED';
  return (
    <div className="flex flex-1 flex-col">
      <BackBar to="/app/settings" label="Store settings" />
      <div className="flex flex-col gap-4 p-4 lg:gap-6 lg:p-0">
        <div className="flex flex-col gap-1">
          <h1 className="type-display">
            <span className="lg:hidden">WhatsApp connection</span>
            <span className="hidden lg:inline">WhatsApp and protected chats</span>
          </h1>
          <p className="type-body-sm text-fg-secondary">
            <span className="lg:hidden">Manage your linked number and personal chat protection.</span>
            <span className="hidden lg:inline">Manage the linked number and decide which conversations the AI should leave alone.</span>
          </p>
        </div>

        {/* Phone */}
        <div className="flex flex-col gap-3 lg:hidden">
          <ConnectionCard />
          <Card className="flex flex-col gap-1">
            <p className="type-subtitle">Protect personal chats</p>
            <p className="type-body-sm text-fg-secondary">{PROTECT_NOTE}</p>
          </Card>
          <Link to="/app/settings/protected-chats" className={cn(buttonClass({ variant: 'secondary' }), 'w-full')}>
            Manage protected chats
          </Link>
          <Link to="/app/settings/whatsapp/relink" className={cn(buttonClass({ variant: 'secondary' }), 'w-full')}>
            {connected ? 'Relink WhatsApp' : 'Reconnect WhatsApp'}
          </Link>
          {connected && (
            <Link to="/app/settings/whatsapp/disconnect" className={cn(buttonClass({ variant: 'ghost' }), 'w-full')}>
              Disconnect
            </Link>
          )}
        </div>

        {/* Desktop */}
        <div className="hidden items-start gap-4 lg:grid lg:grid-cols-[minmax(0,1fr)_340px]">
          <Card className="flex flex-col gap-3 p-5">
            <h2 className="type-title">Protected chats</h2>
            <ProtectedChats />
          </Card>
          <div className="flex flex-col gap-4">
            <ConnectionCard />
            <Card className="flex flex-col gap-2 p-5">
              <h2 className="type-title">Protect personal chats</h2>
              <p className="type-body-sm text-fg-secondary">{PROTECT_NOTE}</p>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}

/** Figma "Protected chats" (31:4367). On desktop this lives on the WhatsApp page; the route still works there. */
export function ProtectedChatsPage() {
  return (
    <div className="flex flex-1 flex-col">
      <BackBar to="/app/settings/whatsapp" label="Store settings" />
      <div className="mx-auto flex w-full max-w-[640px] flex-col gap-4 p-4 lg:p-0">
        <div className="flex flex-col gap-1">
          <h1 className="type-display">Protected chats</h1>
          <p className="type-body-sm text-fg-secondary">Keep the AI out of personal or ignored conversations.</p>
        </div>
        <Card>
          <ProtectedChats addButton="primary" />
        </Card>
        <Card className="flex flex-col gap-1">
          <p className="type-subtitle">What protection does</p>
          <p className="type-body-sm text-fg-secondary">The AI stays out of personal chats and does not reply to numbers on your ignore list.</p>
        </Card>
      </div>
    </div>
  );
}

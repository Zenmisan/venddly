import { ArrowLeft, Check, Link2, TriangleAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import { Banner } from '../../components/ui/Banner';
import { Button, buttonClass } from '../../components/ui/Button';
import { Card } from '../../components/ui/Card';
import { Input } from '../../components/ui/Input';
import { formatMinSec, useCountdown } from '../../features/onboarding/useCountdown';
import { normalizeNigerianPhone } from '../../features/onboarding/validate';
import { QrCode } from '../../features/whatsapp/QrCode';
import { useWhatsAppPairing } from '../../features/whatsapp/useWhatsAppPairing';
import { displayPhone, useWhatsAppStatus } from '../../features/whatsapp/useWhatsAppSettings';
import { cn } from '../../lib/cn';
import { useActiveStore } from '../../state/StoreContext';

const STEPS = ['Open Linked devices.', 'Choose Link with phone number instead.', 'Enter the code shown above.'];

/**
 * WhatsApp recovery: Figma "Pairing code" (32:1785), "Pairing code expired" (32:1810),
 * "New pairing code" (32:1835), "Reconnected" (32:1860). Same live pairing as onboarding.
 */
export function RelinkWhatsAppPage() {
  const { store } = useActiveStore();
  const status = useWhatsAppStatus();
  const pairing = useWhatsAppPairing(store.id);
  const timer = useCountdown(120);
  const known = status.data?.phoneNumber ? `0${status.data.phoneNumber.replace(/^\+?234/, '')}` : '';
  const [phone, setPhone] = useState('');
  const [phoneError, setPhoneError] = useState<string>();
  const view = pairing.view;
  const expired = view?.phase === 'code' && timer.left === 0;
  const connected = view?.phase === 'connected';

  const request = (p = phone || known) => {
    const n = normalizeNigerianPhone(p);
    if (!n) return setPhoneError('Enter a Nigerian mobile number, like 0803 000 0000.');
    setPhoneError(undefined);
    timer.restart();
    void pairing.start('PAIRING_CODE', n);
  };
  useEffect(() => {
    if (known && !pairing.mode) request(known);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [known]);

  const title = connected ? 'WhatsApp is connected' : expired ? 'Pairing code expired' : 'Reconnect WhatsApp';

  return (
    <div className="mx-auto flex w-full max-w-[640px] flex-1 flex-col">
      <header className="flex items-center gap-3 border-b border-line bg-surface px-4 py-3 lg:border-0 lg:bg-transparent lg:px-0">
        <Link to="/app/settings/whatsapp" aria-label="Back" className="flex size-11 items-center justify-center rounded-full bg-subtle">
          <ArrowLeft className="size-5" strokeWidth={1.5} />
        </Link>
        <p className="type-title">WhatsApp recovery</p>
      </header>
      <div className="flex flex-1 flex-col gap-4 p-4 lg:px-0" aria-live="polite">
        <div className="flex flex-col gap-1">
          <p className="type-caption uppercase text-accent">Connection recovery</p>
          <h1 className="type-display">{title}</h1>
          {!connected && !expired && pairing.mode !== 'QR' && (
            <p className="type-body-sm text-fg-secondary">Enter this code in WhatsApp to link your store again.</p>
          )}
        </div>
        {pairing.requestError && <Banner tone="danger" title={pairing.requestError} />}
        {view?.phase === 'failed' && <Banner tone="danger" title={view.message} />}

        {connected ? (
          <>
            <div className="flex flex-col gap-1 rounded-lg bg-success-subtle p-4">
              <p className="type-subtitle flex items-center gap-2">
                <Check className="size-5" strokeWidth={1.5} aria-hidden /> Connection restored
              </p>
              <p className="type-body-sm text-fg-secondary">New WhatsApp chats can appear in Inbox again.</p>
            </div>
            <Card className="flex flex-col gap-1">
              <p className="type-subtitle flex items-center gap-2">
                <Link2 className="size-5" strokeWidth={1.5} aria-hidden /> Check your AI status
              </p>
              <p className="type-body-sm text-fg-secondary">A WhatsApp connection does not, by itself, turn on the AI.</p>
            </Card>
          </>
        ) : expired ? (
          <div className="flex flex-col gap-1 rounded-lg bg-warning-subtle p-4">
            <p className="type-subtitle flex items-center gap-2">
              <TriangleAlert className="size-5" strokeWidth={1.5} aria-hidden /> This code can no longer be used
            </p>
            <p className="type-body-sm text-fg-secondary">Get a fresh code, then enter the new one under Linked devices in WhatsApp.</p>
          </div>
        ) : (
          <>
            {!known && (
              <Input label="WhatsApp number" type="tel" inputMode="tel" placeholder="0803 000 0000" value={phone} error={phoneError} onChange={(e) => setPhone(e.target.value)} />
            )}
            {known && <p className="type-body-sm text-fg-secondary">For {displayPhone(status.data?.phoneNumber)}</p>}
            {view?.phase === 'code' && (
              <div className="flex flex-col gap-2 rounded-lg bg-accent-subtle p-4">
                <div className="flex items-center justify-between">
                  <p className="type-label flex items-center gap-2">
                    <Link2 className="size-4" strokeWidth={1.5} aria-hidden /> Pairing code
                  </p>
                  <p className="type-caption text-accent">Expires in {formatMinSec(timer.left)}</p>
                </div>
                <p className="type-display tracking-widest" style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {view.code}
                </p>
              </div>
            )}
            {view?.phase === 'qr' && (
              <div className="flex flex-col items-center gap-2 rounded-lg border border-line bg-surface p-4">
                <div className="rounded-md bg-white p-2">
                  <QrCode value={view.qr} />
                </div>
                <p className="type-body-sm text-center text-fg-secondary">In WhatsApp: Linked devices, Link a device, then scan.</p>
              </div>
            )}
            {view?.phase === 'waiting' && (
              <div className="flex items-center gap-3 rounded-lg border border-line bg-subtle p-4">
                <span className="size-5 animate-spin rounded-full border-2 border-accent border-t-transparent" aria-hidden />
                <p className="type-label">Getting your code...</p>
              </div>
            )}
            {pairing.mode !== 'QR' && (
              <Card className="flex flex-col gap-3">
                <p className="type-subtitle">In WhatsApp</p>
                <ol className="flex flex-col gap-2">
                  {STEPS.map((s, i) => (
                    <li key={s} className="type-body-sm flex items-center gap-3">
                      <span className="type-caption flex size-6 items-center justify-center rounded-full bg-subtle">{i + 1}</span>
                      {s}
                    </li>
                  ))}
                </ol>
              </Card>
            )}
          </>
        )}
      </div>

      <footer className="sticky bottom-0 flex flex-col gap-2 border-t border-line bg-surface p-4 pb-[max(1rem,env(safe-area-inset-bottom))] lg:static lg:flex-row lg:border-0 lg:bg-transparent lg:px-0">
        {connected ? (
          <Link to="/app/inbox" className={cn(buttonClass(), 'w-full lg:w-auto')}>
            Back to Inbox
          </Link>
        ) : expired || !view || view.phase === 'failed' ? (
          <>
            <Button className="w-full lg:w-auto" onClick={() => request()}>
              {view ? 'Get a new code' : 'Get pairing code'}
            </Button>
            <Link to="/app/inbox" className="type-button flex min-h-12 items-center justify-center px-6 text-accent">
              Back to Inbox
            </Link>
          </>
        ) : (
          <>
            {pairing.isLive ? (
              <Button className="w-full lg:w-auto" disabled>
                Waiting for WhatsApp...
              </Button>
            ) : (
              <Button className="w-full lg:w-auto" onClick={pairing.confirmMock}>
                I entered the code
              </Button>
            )}
            <Button variant="ghost" className="w-full lg:w-auto" onClick={() => (pairing.mode === 'QR' ? request() : void pairing.start('QR'))}>
              {pairing.mode === 'QR' ? 'Use a pairing code instead' : 'Use a QR code from another device'}
            </Button>
          </>
        )}
      </footer>
    </div>
  );
}

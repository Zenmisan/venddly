import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router';
import { Banner } from '../../components/ui/Banner';
import { Button } from '../../components/ui/Button';
import { Input } from '../../components/ui/Input';
import { useOnboardingDraft } from '../../features/onboarding/OnboardingDraft';
import { NoteCard, StepFrame } from '../../features/onboarding/StepFrame';
import type { StepContext } from '../../features/onboarding/steps';
import { formatMinSec, useCountdown } from '../../features/onboarding/useCountdown';
import { normalizeNigerianPhone } from '../../features/onboarding/validate';
import { QrCode } from '../../features/whatsapp/QrCode';
import { useWhatsAppPairing } from '../../features/whatsapp/useWhatsAppPairing';

const PHONE_ERROR = 'Enter a Nigerian mobile number, like 0803 000 0000.';
const CODE_SECONDS = 120;

/**
 * Link WhatsApp, Figma 13:442, plus the code-expired path (29:134).
 * Live: POST /whatsapp/pair, then the screen follows GET /whatsapp/status until the phone accepts,
 * and moves on by itself. The number field is filled from Create account; the code is made for it.
 * QR: shown on this screen so the merchant can scan it with the phone (from another device).
 */
export function LinkWhatsAppStep({ ctx }: { ctx: StepContext }) {
  const { draft, update } = useOnboardingDraft();
  const navigate = useNavigate();
  const [phone, setPhone] = useState(draft.phone);
  const [phoneError, setPhoneError] = useState<string>();
  const pairing = useWhatsAppPairing(draft.storeId);
  const timer = useCountdown(CODE_SECONDS);
  const view = pairing.view;
  const connected = view?.phase === 'connected' || draft.whatsappLinked;
  // The number the current code was issued for. Editing the number makes that code useless at once.
  const [codePhone, setCodePhone] = useState<string | null>(null);
  const numberChanged = view?.phase === 'code' && codePhone !== null && normalizeNigerianPhone(phone) !== codePhone;
  const codeExpired = view?.phase === 'code' && timer.left === 0;
  const needsNewCode = codeExpired || numberChanged;

  const requestCode = () => {
    const normalized = normalizeNigerianPhone(phone);
    if (!normalized) {
      setPhoneError(PHONE_ERROR);
      return;
    }
    setPhoneError(undefined);
    update({ phone: phone.trim() });
    setCodePhone(normalized);
    timer.restart();
    void pairing.start('PAIRING_CODE', normalized);
  };

  // Ask for a code straight away when Create account already gave a valid number.
  useEffect(() => {
    if (!draft.whatsappLinked && normalizeNigerianPhone(draft.phone) && (draft.storeId || !pairing.isLive)) requestCode();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (view?.phase === 'connected' && !draft.whatsappLinked) update({ whatsappLinked: true });
  }, [view?.phase, draft.whatsappLinked, update]);

  const submit = () => {
    if (connected) return navigate(ctx.nextPath);
    // Sample-data mode has no phone to accept the code, so the button stands in for it.
    if (!pairing.isLive && (view?.phase === 'code' || view?.phase === 'qr')) return pairing.confirmMock();
    if (!view || needsNewCode || view.phase === 'failed') return requestCode();
  };

  const primaryLabel = connected
    ? 'Continue'
    : !view || needsNewCode || view.phase === 'failed'
      ? view
        ? 'Get a new code'
        : 'Get pairing code'
      : pairing.isLive
        ? 'Waiting for WhatsApp...'
        : 'I have entered the code';

  return (
    <StepFrame
      ctx={ctx}
      title="Link your WhatsApp"
      subtitle={
        pairing.mode === 'QR'
          ? 'On your phone, open WhatsApp → Linked devices → Link a device, then scan this code.'
          : 'On this phone, open WhatsApp → Linked devices → Link with phone number instead. Then enter this code.'
      }
      primary={{
        label: primaryLabel,
        disabled: pairing.isLive && !connected && view !== null && view.phase !== 'failed' && !needsNewCode,
      }}
      onSubmit={submit}
      secondary={
        connected
          ? undefined
          : pairing.mode === 'QR'
            ? { label: 'Use a pairing code instead', onClick: requestCode }
            : { label: 'Use a QR code from another device', onClick: () => void pairing.start('QR') }
      }
    >
      {pairing.requestError && <Banner tone="danger" title={pairing.requestError} />}
      {view?.phase === 'failed' && <Banner tone="danger" title={view.message} />}

      {connected ? (
        <NoteCard tone="success" title="WhatsApp connected">
          {view?.phase === 'connected' && view.phoneNumber ? `Linked to +${view.phoneNumber.replace(/^\+/, '')}. ` : ''}
          Your contacts are syncing in the background. The AI stays off until you go live.
        </NoteCard>
      ) : (
        <>
          {pairing.mode !== 'QR' && (
            <Input
              label="WhatsApp number"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              placeholder="0803 000 0000"
              value={phone}
              error={phoneError}
              onChange={(e) => setPhone(e.target.value)}
              hint={numberChanged ? 'New number. Tap Get a new code to link this one.' : undefined}
            />
          )}

          {view?.phase === 'waiting' && (
            <div className="flex w-full flex-col items-center gap-2 rounded-lg border border-line bg-subtle p-6" aria-live="polite">
              <span className="size-6 animate-spin rounded-full border-2 border-accent border-t-transparent" aria-hidden />
              <p className="type-label">{pairing.mode === 'QR' ? 'Getting your QR code...' : 'Getting your pairing code...'}</p>
            </div>
          )}

          {view?.phase === 'code' && (
            <div className="flex w-full flex-col items-center gap-2 rounded-lg border border-line bg-accent-subtle p-4" aria-live="polite">
              <p className="type-caption text-fg-secondary">Your pairing code</p>
              <p
                className={needsNewCode ? 'type-display text-fg-secondary line-through' : 'type-display tracking-widest'}
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {view.code}
              </p>
              <p className={needsNewCode ? 'type-label text-danger' : 'type-label'}>
                {numberChanged ? 'This code was for the old number' : codeExpired ? 'This code has expired' : `Expires in ${formatMinSec(timer.left)}`}
              </p>
              {needsNewCode && (
                <Button type="button" variant="secondary" size="sm" onClick={requestCode}>
                  Get a new code
                </Button>
              )}
            </div>
          )}

          {view?.phase === 'qr' && (
            <div className="flex w-full flex-col items-center gap-3 rounded-lg border border-line bg-surface p-4" aria-live="polite">
              <div className="rounded-md bg-white p-2">
                <QrCode value={view.qr} />
              </div>
              <p className="type-body-sm text-center text-fg-secondary">The code refreshes by itself every few seconds. Keep this screen open.</p>
            </div>
          )}

          {pairing.mode !== 'QR' && <p className="type-body-sm text-fg-secondary">If the code expires, request a new one or switch to QR.</p>}
        </>
      )}

      <NoteCard title="What Venddly reads">
        We read contact names and numbers only, so you can protect personal chats. We never store your private messages. The AI stays off until you go live.
      </NoteCard>
    </StepFrame>
  );
}

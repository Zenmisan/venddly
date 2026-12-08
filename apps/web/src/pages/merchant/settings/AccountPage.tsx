import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { api } from '../../../api';
import { queryKeys, updateMe } from '../../../api/endpoints';
import { requestPasswordReset, signOut } from '../../../auth/authClient';
import { ScreenHeader } from '../../../components/layout/ScreenHeader';
import { Banner } from '../../../components/ui/Banner';
import { Button } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Input } from '../../../components/ui/Input';
import { ToggleRow } from '../../../components/ui/Toggle';
import { normalizeNigerianPhone } from '../../../features/onboarding/validate';
import { SAVE_ERROR } from '../../../features/settings/useSettings';
import { CONSENTS } from '../../../legal/consents';
import { copy } from '../../../copy/en';
import { useActiveStore } from '../../../state/StoreContext';
import { Body, Page } from '../money/PlanSubPages';
import { Saved, Section } from './parts';

/** Account settings (no Figma frame): GET/PATCH /me, password reset email, sign out. Every role can open it. */
export function AccountPage() {
  const { me, store, role } = useActiveStore();
  const qc = useQueryClient();
  const navigate = useNavigate();
  const [name, setName] = useState(me.user.name ?? '');
  const [phone, setPhone] = useState(me.user.phoneNumber ?? '');
  const [errors, setErrors] = useState<{ name?: string; phone?: string; form?: string }>({});
  const [saved, setSaved] = useState(false);
  const [reset, setReset] = useState<'idle' | 'busy' | 'sent' | 'error'>('idle');
  const [signingOut, setSigningOut] = useState(false);
  const save = useMutation({ mutationFn: (b: Parameters<typeof updateMe>[1]) => updateMe(api, b), onSuccess: () => qc.invalidateQueries({ queryKey: queryKeys.me }) });

  const submit = async () => {
    const normalized = phone.trim() ? normalizeNigerianPhone(phone) : null;
    const e = { name: name.trim() ? undefined : 'Enter your name.', phone: phone.trim() && !normalized ? 'Enter a Nigerian number, e.g. 0803 000 0000.' : undefined };
    setErrors(e);
    setSaved(false);
    if (e.name || e.phone) return;
    try {
      await save.mutateAsync({ name: name.trim(), ...(normalized ? { phoneNumber: normalized } : {}) });
      setSaved(true);
    } catch {
      setErrors({ form: SAVE_ERROR });
    }
  };

  return (
    <Page>
      <ScreenHeader back="/app/settings" backLabel="Store settings" title="Your account" subtitle={`Signed in as ${me.user.email} · ${copy.roles[role]} at ${store.name}`} />
      <Body>
        <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start">
          <Section title="Profile">
            <div className="flex flex-col gap-3">
              <Input label="Your name" value={name} maxLength={120} autoComplete="name" onChange={(e) => setName(e.target.value)} error={errors.name} />
              <Input label="Email" value={me.user.email} disabled hint="Your login email cannot be changed here. Contact support to change it." />
              <Input label="Phone number" inputMode="tel" autoComplete="tel" placeholder="0803 000 0000" value={phone} onChange={(e) => setPhone(e.target.value)} error={errors.phone} />
              {errors.form && <Banner tone="danger" title={errors.form} />}
              <Saved show={saved} />
              <Button loading={save.isPending} onClick={() => void submit()} className="lg:self-start">
                Save profile
              </Button>
            </div>
          </Section>
          <div className="flex flex-col gap-3">
            <Section title="Emails from Venddly">
              <ToggleRow
                label="Tips and product updates"
                hint={CONSENTS.marketing.wording}
                checked={me.user.marketingOptIn}
                disabled={save.isPending}
                onChange={(v) => save.mutate({ marketingOptIn: v })}
              />
              <p className="type-caption pt-1 text-fg-secondary">Order, payment and security emails are always sent.</p>
            </Section>
            <Section title="Password">
              <p className="type-body-sm text-fg-secondary">
                {reset === 'sent' ? `We sent a reset link to ${me.user.email}.` : reset === 'error' ? 'We could not send the email. Try again.' : 'We email you a link to choose a new password.'}
              </p>
              <Button
                variant="secondary"
                className="mt-2 lg:self-start"
                loading={reset === 'busy'}
                disabled={reset === 'sent'}
                onClick={async () => {
                  setReset('busy');
                  const r = await requestPasswordReset(me.user.email);
                  setReset(r.ok ? 'sent' : 'error');
                }}
              >
                Send password reset link
              </Button>
            </Section>
            <Card className="flex flex-col gap-2">
              <Button
                variant="secondary"
                loading={signingOut}
                onClick={async () => {
                  setSigningOut(true);
                  await signOut();
                  qc.clear();
                  navigate('/login', { replace: true });
                }}
              >
                Sign out
              </Button>
              {role === 'OWNER' && (
                <Link to="/app/settings/privacy/delete" className="type-label self-center py-2 text-danger">
                  Delete my account
                </Link>
              )}
            </Card>
          </div>
        </div>
      </Body>
    </Page>
  );
}

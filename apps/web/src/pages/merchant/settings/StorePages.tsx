import { formatNairaFromKobo, type NotificationPreferencesInput } from '@venddly/shared';
import { Bell, ChevronRight, Landmark, RefreshCw, Shield, Smartphone, Trash2, Truck, User, Users, type LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router';
import { ScreenFooter, ScreenHeader } from '../../../components/layout/ScreenHeader';
import { Badge } from '../../../components/ui/Badge';
import { Banner } from '../../../components/ui/Banner';
import { Button, buttonClass } from '../../../components/ui/Button';
import { Card } from '../../../components/ui/Card';
import { Checkbox } from '../../../components/ui/Checkbox';
import { Input } from '../../../components/ui/Input';
import { Select } from '../../../components/ui/Select';
import { ToggleRow } from '../../../components/ui/Toggle';
import { nairaToKobo } from '../../../features/catalog/catalogModel';
import { validateZone } from '../../../features/settings/settingsModel';
import { SAVE_ERROR, isMissingRoute, useConsents, useSettingsActions, useStoreSettings, useTeam, useZones } from '../../../features/settings/useSettings';
import { api } from '../../../api';
import { requestAccountDeletion, requestDataExport } from '../../../api/settings';
import { legalPath } from '../../../legal/documents';
import { cn } from '../../../lib/cn';
import { useActiveStore } from '../../../state/StoreContext';
import { shortDate } from '../../../features/money/moneyModel';
import { Body, Page } from '../money/PlanSubPages';
import { Loading, NotAvailable, OpenRow, Saved, Section } from './parts';

const SETTINGS_TABS: Array<{ to: string; label: string; hint: string; Icon: LucideIcon }> = [
  { to: '/app/settings/whatsapp', label: 'WhatsApp connection', hint: 'Linked number and protected chats', Icon: Smartphone },
  { to: '/app/settings/delivery', label: 'Delivery zones', hint: 'Delivery areas and rates', Icon: Truck },
  { to: '/app/settings/payout', label: 'Payout bank account', hint: 'Verified Paystack payout destination', Icon: Landmark },
  { to: '/app/settings/notifications', label: 'Notifications', hint: 'Chat, payment and AI usage alerts', Icon: Bell },
  { to: '/app/settings/team', label: 'Team access', hint: 'Owners and staff', Icon: Users },
  { to: '/app/settings/privacy', label: 'Privacy and legal', hint: 'Terms, consent, and account data', Icon: Shield },
  { to: '/app/settings/account', label: 'Your account', hint: 'Name, phone, password, sign out', Icon: User },
];

/** Store settings hub "/app/settings": VendorMind's Settings.tsx (vertical tabs card + raised panel). */
export function StoreSettingsPage() {
  const { store, role } = useActiveStore();
  const settings = useStoreSettings();
  const s = settings.data?.store;
  const field = (label: string, value: string, mono = false) => (
    <div style={{ display: 'grid', gap: '0.375rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-2)' }}>
      {label}
      <div className={mono ? 'input mono' : 'input'} style={{ opacity: 0.85, display: 'flex', alignItems: 'center' }}>{value}</div>
    </div>
  );
  return (
    <div>
      <div className="page-header animate-fade-up" style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem', marginBottom: '2rem' }}>
        <div>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800, margin: 0, color: 'var(--text)' }}>Settings</h1>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-3)', marginTop: '0.25rem' }}>Manage your WhatsApp connection, delivery, alerts, team, and data.</p>
        </div>
        <button className="btn-ghost" onClick={() => void settings.refetch()} disabled={settings.isFetching}>
          <RefreshCw size={13} style={{ animation: settings.isFetching ? 'spin-slow 1s linear infinite' : 'none' }} />
          Refresh
        </button>
      </div>

      <div className="dashboard-grid animate-fade-up-1" style={{ alignItems: 'start' }}>
        <nav className="card" aria-label="Settings sections" style={{ padding: '0.5rem', display: 'flex', flexDirection: 'column', gap: '2px' }}>
          {SETTINGS_TABS.map((tab) => (
            <Link key={tab.to} to={tab.to} className="vd-settings-tab">
              <tab.Icon size={16} />
              <span style={{ flex: 1, minWidth: 0 }}>
                <span style={{ display: 'block' }}>{tab.label}</span>
                <span style={{ display: 'block', fontSize: '0.72rem', color: 'var(--text-3)', fontWeight: 400 }}>{tab.hint}</span>
              </span>
              <ChevronRight size={14} color="var(--text-3)" />
            </Link>
          ))}
        </nav>

        <section className="card-raised" style={{ padding: '2rem', background: 'var(--surface)' }}>
          <div style={{ display: 'grid', gap: '1.5rem' }}>
            <div>
              <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 800, margin: 0 }}>Business Profile</h2>
              <p style={{ fontSize: '0.82rem', color: 'var(--text-3)', margin: '0.25rem 0 0' }}>How your store appears to customers.</p>
            </div>
            {settings.isPending ? (
              <div style={{ display: 'grid', gap: '1rem' }}>
                <div className="skeleton" style={{ height: 44, width: '40%' }} />
                <div className="skeleton" style={{ height: 44 }} />
                <div className="skeleton" style={{ height: 44 }} />
              </div>
            ) : (
              <>
                {role === 'OWNER' ? <StoreNameForm current={s?.name ?? store.name} /> : field('Store name', s?.name ?? store.name)}
                {field('Store handle', s?.slug ?? store.slug, true)}
                {s?.category ? field('Category', s.category) : null}
                {field('AI assistant', s?.aiName ? `${s.aiName} · ${s.aiTone.toLowerCase()} tone` : `Default name · ${(s?.aiTone ?? 'friendly').toLowerCase()} tone`)}
                <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                  <span className="badge" style={{ background: store.isLive ? 'rgba(22,163,74,0.1)' : 'rgba(245,158,11,0.1)', color: store.isLive ? '#16a34a' : '#d97706' }}>
                    {store.isLive ? 'Store is live' : 'Not live yet'}
                  </span>
                  <span className="badge" style={{ background: 'rgba(99,102,241,0.1)', color: '#818CF8' }}>Your role: {role.replace('_', ' ').toLowerCase()}</span>
                </div>
                {role === 'OWNER' && (
                  <Link to="/app/ai" className="btn-primary" style={{ justifySelf: 'start', textDecoration: 'none' }}>
                    Edit AI personality and greeting
                  </Link>
                )}
              </>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

/** Store name editor for owners. The AI greets buyers with this name, so changes apply to new chats straight away. */
function StoreNameForm({ current }: { current: string }) {
  const { profile } = useSettingsActions();
  const [name, setName] = useState(current);
  const [error, setError] = useState<string>();
  const [saved, setSaved] = useState(false);
  useEffect(() => setName(current), [current]);
  const trimmed = name.trim();
  const changed = trimmed !== current.trim();
  const save = async () => {
    setSaved(false);
    if (trimmed.length < 2) return setError('Enter a store name of at least 2 characters.');
    setError(undefined);
    try {
      await profile.mutateAsync({ name: trimmed });
      setSaved(true);
    } catch {
      setError(SAVE_ERROR);
    }
  };
  return (
    <form
      style={{ display: 'grid', gap: '0.5rem' }}
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
    >
      <Input
        label="Store name"
        value={name}
        maxLength={120}
        onChange={(e) => {
          setName(e.target.value);
          setSaved(false);
        }}
        error={error}
        hint="Your AI uses this name when it greets buyers on WhatsApp."
      />
      {changed && (
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Button type="submit" disabled={profile.isPending}>{profile.isPending ? 'Saving...' : 'Save store name'}</Button>
          <Button type="button" variant="secondary" onClick={() => { setName(current); setError(undefined); }}>Cancel</Button>
        </div>
      )}
      <Saved show={saved && !changed} />
    </form>
  );
}

/* ---------- Delivery zones ---------- */

/** Figma 31:4441 (phone), 31:5347 (web). */
export function DeliveryZonesPage() {
  const zones = useZones();
  const { addZone, editZone, removeZone } = useSettingsActions();
  const [editing, setEditing] = useState<string | 'new' | null>(null);
  const [name, setName] = useState('');
  const [fee, setFee] = useState('');
  const [eta, setEta] = useState('');
  const [pickup, setPickup] = useState(false);
  const [errors, setErrors] = useState<{ name?: string; fee?: string; form?: string }>({});

  const open = (id: string | 'new') => {
    const z = zones.data?.items.find((x) => x.id === id);
    setName(z?.name ?? '');
    setFee(z ? String(z.feeKobo / 100) : '');
    setEta(z?.estimatedTimeText ?? '');
    setPickup(z?.pickupAvailable ?? false);
    setErrors({});
    setEditing(id);
  };
  const save = async () => {
    const e = validateZone(name, fee);
    setErrors(e);
    if (e.name || e.fee) return;
    try {
      const zone = { name: name.trim(), feeKobo: nairaToKobo(fee) ?? 0, ...(eta.trim() ? { estimatedTimeText: eta.trim() } : {}), pickupAvailable: pickup };
      if (editing && editing !== 'new') await editZone.mutateAsync({ zoneId: editing, ...zone });
      else await addZone.mutateAsync(zone);
      setEditing(null);
    } catch {
      setErrors({ form: SAVE_ERROR });
    }
  };

  const form = (
    <Card className="flex flex-col gap-3 ring-2 ring-accent">
      <p className="type-subtitle">{editing === 'new' ? 'Add delivery zone' : 'Edit delivery zone'}</p>
      <Input label="Area" placeholder="e.g. Lekki and Ajah" value={name} onChange={(e) => setName(e.target.value)} error={errors.name} maxLength={100} />
      <Input label="Delivery fee" leading="₦" inputMode="decimal" placeholder="2,500" value={fee} onChange={(e) => setFee(e.target.value)} error={errors.fee} />
      <Input label="Delivery time (optional)" placeholder="e.g. Same day" value={eta} onChange={(e) => setEta(e.target.value)} maxLength={80} />
      <Checkbox label="Customers can also pick up in this area" checked={pickup} onChange={(e) => setPickup(e.target.checked)} />
      {errors.form && <Banner tone="danger" title={errors.form} />}
      <div className="flex flex-wrap gap-2">
        <Button loading={addZone.isPending || editZone.isPending} onClick={() => void save()}>
          Save zone
        </Button>
        <Button variant="ghost" onClick={() => setEditing(null)}>
          Cancel
        </Button>
        {editing !== 'new' && editing && (
          <Button variant="ghost" className="text-danger" onClick={() => void removeZone.mutateAsync(editing).then(() => setEditing(null), () => setErrors({ form: SAVE_ERROR }))}>
            <Trash2 className="size-4" strokeWidth={1.5} /> Delete
          </Button>
        )}
      </div>
    </Card>
  );

  return (
    <Page>
      <ScreenHeader back="/app/settings" backLabel="Store settings" title="Delivery zones" subtitle="Set the prices your AI quotes to customers." />
      <Body>
        {zones.isPending ? (
          <Loading />
        ) : (
          <div className="flex flex-col gap-3 lg:max-w-2xl">
            <Card className="flex flex-col">
              {!zones.data?.items.length && <p className="type-body-sm pb-2 text-fg-secondary">No zones yet. Without zones, the AI asks you for a delivery price each time.</p>}
              {zones.data?.items.map((z) => (
                <div key={z.id} className="flex items-center gap-3 border-t border-line py-3 first:border-0">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="type-label">{z.name}</span>
                    <span className="type-body-sm text-fg-secondary">
                      {z.feeKobo ? formatNairaFromKobo(z.feeKobo) : 'Free'}
                      {z.estimatedTimeText ? ` · ${z.estimatedTimeText}` : ''}
                      {z.pickupAvailable ? ' · pickup' : ''}
                    </span>
                  </span>
                  <button type="button" className="type-label min-h-11 px-2 text-link" onClick={() => open(z.id)}>
                    Edit
                  </button>
                </div>
              ))}
              {editing === null && (
                <Button variant="secondary" className="mt-2 self-start" onClick={() => open('new')}>
                  Add delivery zone
                </Button>
              )}
            </Card>
            {editing !== null && form}
            <p className="type-caption text-fg-secondary">For places outside these zones, the AI hands the chat to you to agree a price.</p>
          </div>
        )}
      </Body>
    </Page>
  );
}

/* ---------- Notifications ---------- */

/** Figma 31:4589 (phone), 31:5529 (web). WhatsApp disconnected cannot be turned off. */
export function NotificationsPage() {
  const { data } = useStoreSettings();
  const { notifications } = useSettingsActions();
  const [p, setP] = useState<NotificationPreferencesInput | null>(null);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState<string>();
  useEffect(() => {
    if (data && !p) setP(data.notifications as NotificationPreferencesInput);
  }, [data, p]);
  const update = async (patch: Partial<NotificationPreferencesInput>) => {
    if (!p) return;
    const next = { ...p, ...patch, whatsappDisconnect: true };
    setP(next);
    setSaved(false);
    setError(undefined);
    try {
      await notifications.mutateAsync(next);
      setSaved(true);
    } catch {
      setP(p);
      setError(SAVE_ERROR);
    }
  };
  return (
    <Page>
      <ScreenHeader back="/app/settings" backLabel="Store settings" title="Notifications" subtitle="Choose which events you want to hear about." />
      <Body>
        {!p ? (
          <Loading />
        ) : (
          <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start">
            <Section title="Events">
              <ToggleRow label="A chat needs me" checked={p.handoff} onChange={(v) => void update({ handoff: v })} />
              <ToggleRow label="New paid order" checked={p.newOrder} onChange={(v) => void update({ newOrder: v })} />
              <ToggleRow label="WhatsApp disconnected" hint="This alert cannot be turned off." checked locked="Always on" onChange={() => undefined} />
              <ToggleRow label="Usage and credit warnings" checked={p.creditExpiry} onChange={(v) => void update({ creditExpiry: v })} />
              <ToggleRow label="Low stock" checked={p.lowStock} onChange={(v) => void update({ lowStock: v })} />
              <ToggleRow label="Disputes" hint="A customer disputed a payment." checked={p.dispute} onChange={(v) => void update({ dispute: v })} />
            </Section>
            <div className="flex flex-col gap-3">
              <Section title="How we tell you">
                <ToggleRow label="Push notifications" checked={p.channels.push} onChange={(v) => void update({ channels: { ...p.channels, push: v } })} />
                <ToggleRow label="Email" checked={p.channels.email} onChange={(v) => void update({ channels: { ...p.channels, email: v } })} />
                <ToggleRow label="In the app" checked={p.channels.inApp} onChange={(v) => void update({ channels: { ...p.channels, inApp: v } })} />
              </Section>
              {error && <Banner tone="danger" title={error} />}
              <Saved show={saved} />
            </div>
          </div>
        )}
      </Body>
    </Page>
  );
}

/* ---------- Team ---------- */

const ROLE_HINT: Record<string, string> = { SALES_REP: 'Can reply to chats and manage orders', INVENTORY_MANAGER: 'Can manage products and stock' };

/** Figma 31:4663 (phone), 31:5620 (web). */
export function TeamPage() {
  const team = useTeam();
  const { setRole, removeMember } = useSettingsActions();
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const act = (p: Promise<unknown>) => p.then(() => setConfirmRemove(null), () => setError(SAVE_ERROR));
  return (
    <Page>
      <ScreenHeader back="/app/settings" backLabel="Store settings" title="Team access" subtitle="Manage who can work in your store." />
      <Body>
        {team.isPending ? (
          <Loading />
        ) : (
          <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start">
            <Card className="flex flex-col">
              {(team.data?.members ?? []).map((m) => (
                <div key={m.id} className="flex items-center gap-3 border-t border-line py-3 first:border-0">
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="type-label truncate">{m.name || m.email}</span>
                    <span className="type-body-sm text-fg-secondary">{m.acceptedAt ? (ROLE_HINT[m.role] ?? m.email) : 'Invite sent'}</span>
                  </span>
                  {m.role === 'OWNER' ? (
                    <Badge tone="success">Owner</Badge>
                  ) : (
                    <span className="flex items-center gap-1">
                      <select
                        aria-label={`Access level for ${m.name || m.email}`}
                        value={m.role}
                        onChange={(e) => void act(setRole.mutateAsync({ memberId: m.id, role: e.target.value as 'SALES_REP' | 'INVENTORY_MANAGER' }))}
                        className="type-caption min-h-11 rounded-full border border-line bg-subtle px-2"
                      >
                        <option value="SALES_REP">Staff</option>
                        <option value="INVENTORY_MANAGER">Stock manager</option>
                      </select>
                      {confirmRemove === m.id ? (
                        <button type="button" className="type-label min-h-11 px-2 text-danger" onClick={() => void act(removeMember.mutateAsync(m.id))}>
                          Tap to remove
                        </button>
                      ) : (
                        <button type="button" aria-label={`Remove ${m.name || m.email}`} className="flex size-11 items-center justify-center text-fg-secondary hover:text-danger" onClick={() => setConfirmRemove(m.id)}>
                          <Trash2 className="size-5" strokeWidth={1.5} />
                        </button>
                      )}
                    </span>
                  )}
                </div>
              ))}
              {team.isError && <p className="type-body-sm text-danger">We could not load your team. Refresh to try again.</p>}
              {error && <p className="type-body-sm text-danger">{error}</p>}
            </Card>
            <div className="flex flex-col gap-3">
              <div className="flex flex-col gap-1 rounded-lg bg-accent-subtle p-4">
                <p className="type-subtitle">What staff can access</p>
                <p className="type-body-sm text-fg-secondary">Staff can reply to chats and manage orders. Stock managers handle products. Only the owner sees billing and payouts.</p>
              </div>
              <Link to="/app/settings/team/invite" className={cn(buttonClass(), 'w-full')}>
                Invite teammate
              </Link>
            </div>
          </div>
        )}
      </Body>
    </Page>
  );
}

/** Figma 31:4737. */
export function InviteTeammatePage() {
  const { invite } = useSettingsActions();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState<'SALES_REP' | 'INVENTORY_MANAGER'>('SALES_REP');
  const [error, setError] = useState<string>();
  const [form, setForm] = useState<string>();
  const send = async () => {
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Enter a valid email address.');
    setError(undefined);
    setForm(undefined);
    try {
      await invite.mutateAsync({ email: email.trim(), role });
      navigate('/app/settings/team');
    } catch {
      setForm(SAVE_ERROR);
    }
  };
  return (
    <Page>
      <ScreenHeader back="/app/settings/team" backLabel="Team access" title="Invite a teammate" />
      <Body>
        <div className="flex flex-col gap-3 lg:max-w-md">
          <Card className="flex flex-col gap-3">
            <Input label="Email address" type="email" placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} error={error} />
            <Select label="Access level" value={role} onChange={(e) => setRole(e.target.value as typeof role)}>
              <option value="SALES_REP">Staff</option>
              <option value="INVENTORY_MANAGER">Stock manager</option>
            </Select>
          </Card>
          <Card className="flex flex-col gap-1">
            <p className="type-subtitle">{role === 'SALES_REP' ? 'Staff permissions' : 'Stock manager permissions'}</p>
            <p className="type-body-sm text-fg-secondary">
              {role === 'SALES_REP' ? 'Staff can reply to chats and manage orders. They cannot see billing.' : 'Stock managers can add and edit products and stock. They cannot see chats or billing.'}
            </p>
          </Card>
          {form && <Banner tone="danger" title={form} />}
        </div>
      </Body>
      <ScreenFooter>
        <Button loading={invite.isPending} className="w-full lg:w-auto" onClick={() => void send()}>
          Send invitation
        </Button>
        <Link to="/app/settings/team" className={cn(buttonClass({ variant: 'ghost' }), 'w-full lg:w-auto')}>
          Cancel
        </Link>
      </ScreenFooter>
    </Page>
  );
}

/* ---------- Privacy and legal ---------- */

/** Figma 31:4774 (phone), 31:5711 (web). */
export function PrivacyLegalPage() {
  const [exportState, setExportState] = useState<'idle' | 'busy' | 'sent' | 'missing' | 'error'>('idle');
  const requestExport = async () => {
    setExportState('busy');
    try {
      await requestDataExport(api);
      setExportState('sent');
    } catch (e) {
      setExportState(isMissingRoute(e) ? 'missing' : 'error');
    }
  };
  return (
    <Page>
      <ScreenHeader back="/app/settings" backLabel="Store settings" title="Privacy and legal" subtitle="Manage your data and review terms." />
      <Body>
        <div className="flex flex-col gap-3 lg:grid lg:grid-cols-2 lg:items-start">
          <Card className="flex flex-col">
            <OpenRow to={legalPath('terms')} label="Terms of service" />
            <OpenRow to={legalPath('payments')} label="Payments Terms" />
            <OpenRow to={legalPath('privacy')} label="Privacy policy" />
            <OpenRow to="/app/settings/privacy/consents" label="Consent log" hint="Who agreed to what, and when" />
            <button type="button" onClick={() => void requestExport()} disabled={exportState === 'busy'} className="flex min-h-14 items-center gap-3 border-t border-line py-2 text-left">
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="type-label">Download my data</span>
                <span className="type-body-sm text-fg-secondary">
                  {exportState === 'sent'
                    ? 'Request received. We email you a download link within 30 days.'
                    : exportState === 'missing'
                      ? 'Not available in the app yet. Email support to ask for a copy.'
                      : exportState === 'error'
                        ? 'That did not go through. Try again.'
                        : 'Get a copy of your store data'}
                </span>
              </span>
              <span className="type-label text-link">{exportState === 'busy' ? '...' : 'Request'}</span>
            </button>
          </Card>
          <div className="flex flex-col gap-2 rounded-lg bg-danger-subtle p-4">
            <p className="type-subtitle text-danger">Delete my account</p>
            <p className="type-body-sm text-fg-secondary">Review account deletion separately from downloading your data.</p>
            <Link to="/app/settings/privacy/delete" className={cn(buttonClass({ variant: 'danger' }), 'self-start')}>
              Review account deletion
            </Link>
          </div>
        </div>
      </Body>
    </Page>
  );
}

const DOC_LABEL: Record<string, string> = {
  TERMS_OF_SERVICE: 'Terms of Service',
  PAYMENTS_TERMS: 'Payments Terms',
  CREDITS_AND_SUBSCRIPTION_TERMS: 'Credits and Subscription Terms',
  PRIVACY_POLICY: 'Privacy Policy',
  ACCEPTABLE_USE_POLICY: 'Acceptable Use Policy',
  CONTACT_SYNC_CONSENT: 'Contact sync',
  GO_LIVE_ACKNOWLEDGMENT: 'Go live',
  BANK_ACCOUNT_TERMS: 'Bank account terms',
  CREDIT_EXPIRY_NOTICE: 'Credit expiry',
  AUTO_RENEW_CONSENT: 'Auto-renew',
};

/** Figma 31:4848. GET /stores/:id/consents. */
export function ConsentLogPage() {
  const consents = useConsents();
  const items = consents.data?.items ?? [];
  return (
    <Page>
      <ScreenHeader back="/app/settings/privacy" backLabel="Privacy and legal" title="Consent log" subtitle="See who agreed to what, and when." />
      <Body>
        {consents.isPending ? (
          <Loading />
        ) : consents.isError && isMissingRoute(consents.error) ? (
          <NotAvailable what="The consent log" />
        ) : !items.length ? (
          <Card className="flex flex-col gap-1">
            <Badge tone="success" className="self-start">
              Consent records
            </Badge>
            <p className="type-subtitle pt-1">No consent events yet</p>
            <p className="type-body-sm text-fg-secondary">When there's a consent record, it will appear here with the person, what they agreed to, and when.</p>
          </Card>
        ) : (
          <Card className="flex flex-col lg:max-w-2xl">
            {items.map((c) => (
              <div key={c.id} className="flex flex-col border-t border-line py-3 first:border-0">
                <span className="type-label">{DOC_LABEL[c.documentType] ?? c.documentType}</span>
                <span className="type-body-sm text-fg-secondary">
                  {c.userEmail ? `${c.userEmail} · ` : ''}
                  {shortDate(c.acceptedAtUtc)} {new Date(c.acceptedAtUtc).getFullYear()} · version {c.documentVersion}
                </span>
              </div>
            ))}
          </Card>
        )}
      </Body>
      <ScreenFooter>
        <Link to="/app/settings/privacy" className={cn(buttonClass({ variant: 'secondary' }), 'w-full lg:w-auto')}>
          Back to privacy and legal
        </Link>
      </ScreenFooter>
    </Page>
  );
}

/** Account deletion review (no Figma frame beyond the entry card). POST /me/deletion-request. */
export function DeleteAccountPage() {
  const [agreed, setAgreed] = useState(false);
  const [state, setState] = useState<'idle' | 'busy' | 'sent' | 'missing' | 'error'>('idle');
  const [agreeError, setAgreeError] = useState<string>();
  const submit = async () => {
    if (!agreed) return setAgreeError('Tick the box to confirm.');
    setAgreeError(undefined);
    setState('busy');
    try {
      await requestAccountDeletion(api);
      setState('sent');
    } catch (e) {
      setState(isMissingRoute(e) ? 'missing' : 'error');
    }
  };
  return (
    <Page>
      <ScreenHeader back="/app/settings/privacy" backLabel="Privacy and legal" title="Delete my account" />
      <Body>
        <div className="flex flex-col gap-3 lg:max-w-xl">
          <Card className="flex flex-col gap-2">
            <p className="type-subtitle">What happens</p>
            <ul className="type-body-sm list-disc space-y-1 pl-5 text-fg-secondary">
              <li>Your AI stops replying and your WhatsApp number is unlinked.</li>
              <li>Your plan is cancelled. Unused credits are lost and are not refunded.</li>
              <li>Chats and orders are deleted 30 days after the account closes, unless the law requires us to keep them longer.</li>
              <li>Any money you owe stays due.</li>
            </ul>
          </Card>
          <p className="type-body-sm text-fg-secondary">
            Want a copy first? <Link to="/app/settings/privacy" className="text-link underline underline-offset-2">Download your data</Link> before you ask to delete.
          </p>
          {state === 'sent' ? (
            <p className="type-body-sm rounded-lg bg-success-subtle p-4" role="status">
              Request received. We confirm by email before anything is deleted.
            </p>
          ) : (
            <Checkbox checked={agreed} onChange={(e) => setAgreed(e.target.checked)} error={agreeError} label="I understand this deletes my store and cannot be undone." />
          )}
          {state === 'missing' && <Banner tone="info" title="Not available in the app yet" body="Email support from your account email and we will delete your account." />}
          {state === 'error' && <Banner tone="danger" title={SAVE_ERROR} />}
        </div>
      </Body>
      {state !== 'sent' && (
        <ScreenFooter>
          <Button variant="danger" loading={state === 'busy'} className="w-full lg:w-auto" onClick={() => void submit()}>
            Ask to delete my account
          </Button>
          <Link to="/app/settings/privacy" className={cn(buttonClass({ variant: 'ghost' }), 'w-full lg:w-auto')}>
            Keep my account
          </Link>
        </ScreenFooter>
      )}
    </Page>
  );
}

import { RefreshCw, ShieldCheck, Wifi, WifiOff } from 'lucide-react';
import { Link } from 'react-router';
import { DetailHeader } from '../../components/vm/DetailHeader';
import { ProtectedChats } from '../../features/whatsapp/ProtectedChats';
import { displayPhone, useWhatsAppStatus } from '../../features/whatsapp/useWhatsAppSettings';

function ConnectionCard() {
  const { data } = useWhatsAppStatus();
  const connected = data?.status === 'CONNECTED';
  const pairing = data?.status === 'PAIRING';
  const c = connected ? '#16a34a' : '#d97706';
  return (
    <div className="pricing-card vd-wallet-banner" style={{ padding: '1.5rem' }}>
      <span className="badge" style={{ background: `color-mix(in srgb, ${c} 18%, transparent)`, color: connected ? '#4ade80' : '#fbbf24' }}>
        {connected ? <Wifi size={12} /> : <WifiOff size={12} />} {connected ? 'Connected' : pairing ? 'Linking' : 'Disconnected'}
      </span>
      <p className="mono" style={{ margin: '0.85rem 0 0.25rem', fontSize: '1.5rem', fontWeight: 800 }}>{data?.phoneNumber ? displayPhone(data.phoneNumber) : 'No number linked'}</p>
      <p style={{ margin: 0, fontSize: '0.82rem', opacity: 0.75, lineHeight: 1.55 }}>
        {connected ? 'Linked as a companion device' : 'Venddly cannot receive or answer new chats until you link WhatsApp again.'}
      </p>
      <div className="vd-actions" style={{ marginTop: '1.1rem' }}>
        <Link to="/app/settings/whatsapp/relink" className="btn-primary" style={{ textDecoration: 'none' }}>
          <RefreshCw size={14} /> {connected ? 'Relink WhatsApp' : 'Reconnect WhatsApp'}
        </Link>
        {connected && (
          <Link to="/app/settings/whatsapp/disconnect" className="btn-ghost" style={{ textDecoration: 'none', color: '#fff', background: 'rgba(255,255,255,0.08)', borderColor: 'rgba(255,255,255,0.22)' }}>
            Disconnect
          </Link>
        )}
      </div>
    </div>
  );
}

function ProtectNote({ title, body }: { title: string; body: string }) {
  return (
    <div className="card" style={{ padding: '1.25rem' }}>
      <h2 style={{ fontSize: '0.95rem', fontWeight: 800, margin: '0 0 0.5rem', display: 'flex', alignItems: 'center', gap: 8 }}>
        <ShieldCheck size={15} color="#818CF8" /> {title}
      </h2>
      <p style={{ margin: 0, fontSize: '0.84rem', color: 'var(--text-2)', lineHeight: 1.65 }}>{body}</p>
    </div>
  );
}

const PROTECT_NOTE = 'Contact sync uses names and phone numbers to help the AI stay out of personal chats. It does not read the messages in those chats.';

/** WhatsApp connection + protected chats, in VendorMind's Settings card layout. */
export function WhatsAppSettingsPage() {
  return (
    <div className="vd-subpage">
      <DetailHeader back="/app/settings" backLabel="Store settings" title="WhatsApp and protected chats" sub="Manage the linked number and decide which conversations the AI should leave alone." />
      <div className="vd-detail-grid">
        <section className="card-raised animate-fade-up-1" style={{ padding: '1.5rem' }}>
          <h2 style={{ fontSize: '1rem', fontWeight: 800, margin: '0 0 1rem' }}>Protected chats</h2>
          <ProtectedChats />
        </section>
        <aside className="vd-detail-aside" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
          <ConnectionCard />
          <ProtectNote title="Protect personal chats" body={PROTECT_NOTE} />
        </aside>
      </div>
    </div>
  );
}

/** Protected chats on their own (linked from the onboarding checklist and Customers). */
export function ProtectedChatsPage() {
  return (
    <div className="vd-subpage">
      <DetailHeader back="/app/settings/whatsapp" backLabel="WhatsApp connection" title="Protected chats" sub="Keep the AI out of personal or ignored conversations." />
      <div className="vd-detail-grid">
        <section className="card-raised animate-fade-up-1" style={{ padding: '1.5rem' }}>
          <ProtectedChats addButton="primary" />
        </section>
        <aside>
          <ProtectNote title="What protection does" body="The AI stays out of personal chats and does not reply to numbers on your ignore list." />
        </aside>
      </div>
    </div>
  );
}

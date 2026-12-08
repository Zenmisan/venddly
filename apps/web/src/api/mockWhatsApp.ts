import type { WhatsAppStatusResponse } from '@venddly/shared';
import type { IgnoredContactRow, SyncedContactRow } from './whatsapp';

/** Stateful WhatsApp sample data: disconnect, relink with a code, protected chats. */
export const waState: WhatsAppStatusResponse = {
  status: 'CONNECTED',
  phoneNumber: '2348030000000',
  qrCode: null,
  pairingCode: null,
  lastConnectedAt: new Date().toISOString(),
  contactSyncDone: true,
};

const at = new Date().toISOString();
let n = 10;
const ignored: IgnoredContactRow[] = [
  { id: 'ig1', displayName: 'Mum', phoneNumber: '+2348051111111', whatsappLid: null, source: 'ONBOARDING', createdAt: at },
  { id: 'ig2', displayName: 'Bro', phoneNumber: '+2348052222222', whatsappLid: null, source: 'ONBOARDING', createdAt: at },
  { id: 'ig3', displayName: 'Supplier Ken', phoneNumber: '+2348053333333', whatsappLid: null, source: 'MANUAL', createdAt: at },
];
const synced: Omit<SyncedContactRow, 'isIgnored'>[] = [
  { id: 's1', displayName: 'Mum', phoneNumber: '+2348051111111', whatsappLid: null },
  { id: 's2', displayName: 'Bro', phoneNumber: '+2348052222222', whatsappLid: null },
  { id: 's3', displayName: 'Supplier Ken', phoneNumber: '+2348053333333', whatsappLid: null },
  { id: 's4', displayName: 'Aunty Bisi', phoneNumber: '+2348054444444', whatsappLid: null },
  { id: 's5', displayName: 'Landlord', phoneNumber: '+2348055555555', whatsappLid: null },
  { id: 's6', displayName: 'Pastor Femi', phoneNumber: '+2348056666666', whatsappLid: null },
];

const match = (q: string, name: string | null, phone: string | null) =>
  !q || (name ?? '').toLowerCase().includes(q) || (phone ?? '').includes(q.replace(/\D/g, '') || '\u0000');
const body = (init: RequestInit) => (typeof init.body === 'string' ? (JSON.parse(init.body) as Record<string, unknown>) : {});
type Handler = (match: RegExpMatchArray, init: RequestInit, url: URL) => unknown;
const S = '^\\/api\\/v1\\/stores\\/[^/]+';

export const whatsappRoutes: Array<[string, RegExp, Handler]> = [
  ['GET', new RegExp(`${S}\\/whatsapp\\/status$`), () => waState],
  // Sample-data only: stands in for the phone accepting the pairing code.
  [
    'POST',
    new RegExp(`${S}\\/whatsapp\\/mock-connect$`),
    () => {
      Object.assign(waState, { status: 'CONNECTED', pairingCode: null, qrCode: null, lastConnectedAt: new Date().toISOString() });
      return { ok: true };
    },
  ],
  [
    'POST',
    new RegExp(`${S}\\/whatsapp\\/reset$`),
    () => {
      Object.assign(waState, { status: 'DISCONNECTED', qrCode: null, pairingCode: null });
      return { ok: true };
    },
  ],
  [
    'GET',
    new RegExp(`${S}\\/ignore-list$`),
    (_m, _i, url) => {
      const q = (url.searchParams.get('q') ?? '').toLowerCase();
      return { items: ignored.filter((c) => match(q, c.displayName, c.phoneNumber)) };
    },
  ],
  [
    'GET',
    new RegExp(`${S}\\/contacts\\/synced$`),
    (_m, _i, url) => {
      const q = (url.searchParams.get('q') ?? '').toLowerCase();
      return {
        items: synced
          .filter((c) => match(q, c.displayName, c.phoneNumber))
          .map((c) => ({ ...c, isIgnored: ignored.some((i) => i.phoneNumber === c.phoneNumber) })),
      };
    },
  ],
  [
    'POST',
    new RegExp(`${S}\\/ignore-list$`),
    (_m, init) => {
      const contacts = (body(init).contacts as Array<{ phoneNumber: string; displayName?: string }>) ?? [];
      let added = 0;
      for (const c of contacts) {
        if (ignored.some((i) => i.phoneNumber === c.phoneNumber)) continue;
        ignored.push({ id: `ig${n++}`, displayName: c.displayName ?? null, phoneNumber: c.phoneNumber, whatsappLid: null, source: 'MANUAL', createdAt: new Date().toISOString() });
        added++;
      }
      return { addedCount: added };
    },
  ],
  [
    'DELETE',
    new RegExp(`${S}\\/ignore-list\\/([^/]+)$`),
    (m) => {
      const i = ignored.findIndex((c) => c.id === m[1]);
      if (i >= 0) ignored.splice(i, 1);
      return { ok: true };
    },
  ],
];

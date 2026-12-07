export type PairMode = 'PAIRING_CODE' | 'QR';

/** GET /stores/:id/whatsapp/status (docs/API_CONTRACT.md section 4); fields are optional while disconnected. */
export interface WhatsAppStatusDto {
  status: string;
  phoneNumber?: string | null;
  displayName?: string | null;
  qrCode?: string | null;
  pairingCode?: string | null;
  contactSyncDone?: boolean;
}

export type PairingView =
  | { phase: 'waiting' }
  | { phase: 'code'; code: string }
  | { phase: 'qr'; qr: string }
  | { phase: 'connected'; phoneNumber: string | null }
  | { phase: 'failed'; message: string };

export function formatPairingCode(raw: string): string {
  const clean = raw.replace(/[^a-z0-9]/gi, '').toUpperCase();
  return clean.length === 8 ? `${clean.slice(0, 4)}-${clean.slice(4)}` : raw.toUpperCase();
}

/** What the Link WhatsApp screen shows for the latest status. */
export function pairingView(s: WhatsAppStatusDto, mode: PairMode): PairingView {
  if (s.status === 'CONNECTED') return { phase: 'connected', phoneNumber: s.phoneNumber ?? null };
  // After a pair request the server sets PAIRING; LOGGED_OUT afterwards means WhatsApp ended the attempt.
  if (s.status === 'LOGGED_OUT') {
    return { phase: 'failed', message: 'WhatsApp ended the linking attempt. Get a new code and try again.' };
  }
  if (mode === 'QR' && s.qrCode) return { phase: 'qr', qr: s.qrCode };
  if (mode === 'PAIRING_CODE' && s.pairingCode) return { phase: 'code', code: formatPairingCode(s.pairingCode) };
  return { phase: 'waiting' };
}

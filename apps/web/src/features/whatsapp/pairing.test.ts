import { describe, expect, test } from 'bun:test';
import { formatPairingCode, pairingView } from './pairing';

describe('pairingView', () => {
  test('connected wins over any leftover code', () => {
    expect(pairingView({ status: 'CONNECTED', pairingCode: 'ABCD1234', qrCode: 'x', phoneNumber: '2348030000000' }, 'PAIRING_CODE')).toEqual({
      phase: 'connected',
      phoneNumber: '2348030000000',
    });
  });
  test('code mode shows the code once the fleet has written it', () => {
    expect(pairingView({ status: 'PAIRING', pairingCode: 'ABCD1234', qrCode: null }, 'PAIRING_CODE')).toEqual({ phase: 'code', code: 'ABCD-1234' });
  });
  test('qr mode shows the qr string, never the code', () => {
    expect(pairingView({ status: 'PAIRING', pairingCode: 'ABCD1234', qrCode: '2@abc' }, 'QR')).toEqual({ phase: 'qr', qr: '2@abc' });
  });
  test('waiting while the fleet starts the session', () => {
    expect(pairingView({ status: 'PAIRING', pairingCode: null, qrCode: null }, 'PAIRING_CODE')).toEqual({ phase: 'waiting' });
    expect(pairingView({ status: 'DISCONNECTED' }, 'QR')).toEqual({ phase: 'waiting' });
  });
  test('logged out after a pair request is a failure', () => {
    expect(pairingView({ status: 'LOGGED_OUT' }, 'QR').phase).toBe('failed');
  });
});

describe('formatPairingCode', () => {
  test('8 characters split 4-4, other lengths untouched', () => {
    expect(formatPairingCode('abcd1234')).toBe('ABCD-1234');
    expect(formatPairingCode('ABCD-1234')).toBe('ABCD-1234');
    expect(formatPairingCode('123456')).toBe('123456');
  });
});

import { describe, expect, test } from 'bun:test';
import type { StatusStripResponse } from '../../api/types';
import { deriveStatusStrip } from './deriveStatusStrip';

const healthy: StatusStripResponse = {
  whatsappStatus: 'CONNECTED',
  aiLive: true,
  aiOffReason: null,
  planTier: 'STARTER',
  usagePercent: 42,
  creditsRemaining: 0,
  inHeadroom: false,
  pendingHandoffs: 0,
  payoutVerified: true,
};

describe('deriveStatusStrip', () => {
  test('healthy store has no banner', () => {
    const s = deriveStatusStrip(healthy);
    expect(s.whatsapp.tone).toBe('ok');
    expect(s.ai.tone).toBe('ok');
    expect(s.usage.label).toBe('42% used');
    expect(s.banner).toBeNull();
  });

  test('disconnected WhatsApp is a critical banner and wins over everything else', () => {
    const s = deriveStatusStrip({
      ...healthy,
      whatsappStatus: 'LOGGED_OUT',
      aiLive: false,
      payoutVerified: false,
    });
    expect(s.whatsapp.tone).toBe('danger');
    expect(s.banner?.kind).toBe('WHATSAPP_DISCONNECTED');
    expect(s.banner?.severity).toBe('critical');
  });

  test('pairing is a warning, not a disconnect', () => {
    const s = deriveStatusStrip({ ...healthy, whatsappStatus: 'PAIRING' });
    expect(s.whatsapp.tone).toBe('warning');
    expect(s.banner).toBeNull();
  });

  test('AI off for CREDITS shows the amber pay-to-resume banner', () => {
    const s = deriveStatusStrip({ ...healthy, aiLive: false, aiOffReason: 'CREDITS', usagePercent: 100 });
    expect(s.ai.tone).toBe('warning');
    expect(s.banner?.kind).toBe('AI_PAUSED_BY_CREDITS');
    expect(s.banner?.severity).toBe('high');
  });

  test('AI off because the merchant paused it is not blamed on credits', () => {
    const s = deriveStatusStrip({ ...healthy, aiLive: false, aiOffReason: 'MERCHANT_PAUSED' });
    expect(s.ai.tone).toBe('warning');
    expect(s.ai.label).toBe('AI paused');
    expect(s.banner).toBeNull();
  });

  test('AI off because the store is not live yet says so, with no credits banner', () => {
    const s = deriveStatusStrip({ ...healthy, aiLive: false, aiOffReason: 'NOT_LIVE' });
    expect(s.ai.label).toBe('AI off: not live yet');
    expect(s.banner).toBeNull();
  });

  test('the server reason wins over the numbers: credits used up but merchant paused is not a credits banner', () => {
    const s = deriveStatusStrip({ ...healthy, aiLive: false, aiOffReason: 'MERCHANT_PAUSED', usagePercent: null, creditsRemaining: 0 });
    expect(s.banner).toBeNull();
  });

  test('PAYG with zero credits and AI off shows the pay-to-resume banner', () => {
    const s = deriveStatusStrip({ ...healthy, planTier: 'PAYG', usagePercent: null, creditsRemaining: 0, aiLive: false, aiOffReason: 'CREDITS' });
    expect(s.banner?.kind).toBe('AI_PAUSED_BY_CREDITS');
  });

  test('PAYG shows an exact credit number, never a percentage', () => {
    const s = deriveStatusStrip({ ...healthy, planTier: 'PAYG', usagePercent: null, creditsRemaining: 1240 });
    expect(s.usage.label).toBe('1,240 credits');
    expect(s.usage.label).not.toContain('%');
  });

  test('subscription in headroom gets a medium banner', () => {
    const s = deriveStatusStrip({ ...healthy, usagePercent: 100, inHeadroom: true });
    expect(s.usage.tone).toBe('warning');
    expect(s.banner?.kind).toBe('IN_HEADROOM');
    expect(s.banner?.severity).toBe('medium');
  });

  test('usage at 80 percent or more turns amber without a banner', () => {
    const s = deriveStatusStrip({ ...healthy, usagePercent: 80 });
    expect(s.usage.tone).toBe('warning');
    expect(s.banner).toBeNull();
  });

  test('missing payout setup shows a high banner when nothing more urgent is wrong', () => {
    const s = deriveStatusStrip({ ...healthy, payoutVerified: false });
    expect(s.banner?.kind).toBe('PAYOUT_NOT_SET_UP');
    expect(s.banner?.severity).toBe('high');
  });

  describe('strip state (Figma Status strip: Connected, Disconnected, Paused)', () => {
    test('healthy store is Connected with "AI live"', () => {
      const s = deriveStatusStrip(healthy);
      expect(s.state).toBe('connected');
      expect(s.whatsapp.label).toBe('WhatsApp connected');
      expect(s.ai.label).toBe('AI live');
    });

    test('disconnected WhatsApp is Disconnected, tells the merchant to reconnect, AI off', () => {
      const s = deriveStatusStrip({ ...healthy, whatsappStatus: 'DISCONNECTED', aiLive: false });
      expect(s.state).toBe('disconnected');
      expect(s.whatsapp.label).toBe('WhatsApp disconnected. Tap to reconnect');
      expect(s.ai.label).toBe('AI off');
    });

    test('AI out of credits is Paused with the credits reason', () => {
      const s = deriveStatusStrip({ ...healthy, aiLive: false, aiOffReason: 'CREDITS', usagePercent: null, creditsRemaining: 0 });
      expect(s.state).toBe('paused');
      expect(s.ai.label).toBe('AI paused: low credits');
    });

    test('AI off for another reason is Paused without blaming credits', () => {
      const s = deriveStatusStrip({ ...healthy, aiLive: false, aiOffReason: 'MERCHANT_PAUSED' });
      expect(s.state).toBe('paused');
      expect(s.ai.label).toBe('AI paused');
    });

    test('pairing shows as Paused (amber), not Disconnected', () => {
      expect(deriveStatusStrip({ ...healthy, whatsappStatus: 'PAIRING' }).state).toBe('paused');
    });
  });
});

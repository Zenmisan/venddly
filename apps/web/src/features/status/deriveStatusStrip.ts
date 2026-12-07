import { copy } from '../../copy/en';
import type { StatusStripResponse } from '../../api/types';

export type Tone = 'ok' | 'warning' | 'danger' | 'neutral';
export type BannerSeverity = 'critical' | 'high' | 'medium';
export type BannerKind = 'WHATSAPP_DISCONNECTED' | 'AI_PAUSED_BY_CREDITS' | 'PAYOUT_NOT_SET_UP' | 'IN_HEADROOM';

export interface StripChip {
  tone: Tone;
  label: string;
}

export interface StripBanner {
  kind: BannerKind;
  severity: BannerSeverity;
}

/** The three Figma Status strip variants. */
export type StripState = 'connected' | 'disconnected' | 'paused';

export interface StatusStripView {
  state: StripState;
  whatsapp: StripChip;
  ai: StripChip;
  usage: StripChip;
  /** The single most urgent banner (UI/UX Plan, "Global states"), or null when all is well. */
  banner: StripBanner | null;
}

const USAGE_WARNING_PERCENT = 80;

/**
 * Turns the status-strip API response into what the strip and banner show.
 * Order of urgency: WhatsApp disconnected (critical) > AI paused by credits (high)
 * > payout not set up (high) > in headroom (medium).
 */
export function deriveStatusStrip(s: StatusStripResponse): StatusStripView {
  const whatsappDown = s.whatsappStatus === 'DISCONNECTED' || s.whatsappStatus === 'LOGGED_OUT';

  const whatsapp: StripChip = whatsappDown
    ? { tone: 'danger', label: copy.status.whatsappDisconnected }
    : s.whatsappStatus === 'PAIRING'
      ? { tone: 'warning', label: copy.status.whatsappPairing }
      : { tone: 'ok', label: copy.status.whatsappConnected };

  // PAYG (usagePercent null) always shows an exact credit number, never a percentage.
  const usage: StripChip =
    s.usagePercent === null
      ? { tone: s.aiLive ? 'neutral' : 'warning', label: copy.status.credits(s.creditsRemaining) }
      : {
          tone: s.inHeadroom || s.usagePercent >= USAGE_WARNING_PERCENT ? 'warning' : 'neutral',
          label: copy.status.usage(s.usagePercent),
        };

  // The server says why the AI is off (aiOffReason, api_requests.md #8); only CREDITS is a credits problem.
  const outOfCredits = !s.aiLive && s.aiOffReason === 'CREDITS';

  const ai: StripChip = whatsappDown
    ? { tone: 'danger', label: copy.status.aiOff }
    : s.aiLive
      ? { tone: 'ok', label: copy.status.aiLive }
      : {
          tone: 'warning',
          label: outOfCredits
            ? copy.status.aiPausedCredits
            : s.aiOffReason === 'NOT_LIVE'
              ? copy.status.aiNotLive
              : copy.status.aiPaused,
        };

  const state: StripState = whatsappDown
    ? 'disconnected'
    : s.whatsappStatus === 'PAIRING' || !s.aiLive
      ? 'paused'
      : 'connected';

  let banner: StripBanner | null = null;
  if (whatsappDown) banner = { kind: 'WHATSAPP_DISCONNECTED', severity: 'critical' };
  else if (outOfCredits) banner = { kind: 'AI_PAUSED_BY_CREDITS', severity: 'high' };
  else if (!s.payoutVerified) banner = { kind: 'PAYOUT_NOT_SET_UP', severity: 'high' };
  else if (s.inHeadroom) banner = { kind: 'IN_HEADROOM', severity: 'medium' };

  return { state, whatsapp, ai, usage, banner };
}

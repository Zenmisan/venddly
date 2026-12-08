import type { BadgeTone } from '../../components/ui/Badge';

/** IgnoredContact.source: ONBOARDING | INBOX | MANUAL | MOBILE_CONTACTS (schema.prisma). */
export function protectedBadge(source: string): { label: string; tone: BadgeTone } {
  return source === 'ONBOARDING' || source === 'MOBILE_CONTACTS' ? { label: 'Personal', tone: 'accent' } : { label: 'Ignore list', tone: 'neutral' };
}

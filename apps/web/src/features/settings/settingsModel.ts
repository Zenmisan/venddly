import { businessHoursSchema, type AiTone, type BusinessHoursInput } from '@venddly/shared';

export type Hours = BusinessHoursInput;
export type DayKey = keyof Hours['days'];
export const DAY_KEYS: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];
export const DAY_LABEL: Record<DayKey, string> = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };

const day = (closed = false) => ({ closed, open: '09:00', close: '18:00' });
export const DEFAULT_HOURS: Hours = {
  enabled: false,
  days: { mon: day(), tue: day(), wed: day(), thu: day(), fri: day(), sat: day(), sun: day(true) },
};

/** GET /settings returns businessHours as unknown (raw JSON); fill gaps with defaults. */
export function parseHours(raw: unknown): Hours {
  const r = businessHoursSchema.safeParse(raw);
  if (r.success) return r.data;
  const partial = (raw && typeof raw === 'object' ? raw : {}) as Partial<Hours>;
  return { ...DEFAULT_HOURS, ...(typeof partial.enabled === 'boolean' ? { enabled: partial.enabled } : {}) };
}

export function formatTime(hhmm: string): string {
  const [h = 0, m = 0] = hhmm.split(':').map(Number);
  const suffix = h >= 12 ? 'pm' : 'am';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return m ? `${h12}:${String(m).padStart(2, '0')}${suffix}` : `${h12}${suffix}`;
}

/** "Mon to Sat, 8am to 8pm" (Figma AI rules). */
export function hoursSummary(h: Hours): string {
  if (!h.enabled) return 'Not set. The AI replies at any time.';
  const open = DAY_KEYS.filter((d) => !h.days[d].closed);
  if (!open.length) return 'Closed every day';
  const times = new Set(open.map((d) => `${h.days[d].open}-${h.days[d].close}`));
  if (times.size > 1) return 'Different hours each day';
  const first = h.days[open[0]!];
  const range = `${formatTime(first.open)} to ${formatTime(first.close)}`;
  if (open.length === 7) return `Every day, ${range}`;
  const idx = open.map((d) => DAY_KEYS.indexOf(d));
  const consecutive = idx.every((v, i) => i === 0 || v === idx[i - 1]! + 1);
  const days = consecutive && open.length > 2 ? `${DAY_LABEL[open[0]!]} to ${DAY_LABEL[open[open.length - 1]!]}` : open.map((d) => DAY_LABEL[d]).join(', ');
  return `${days}, ${range}`;
}

export function validateZone(name: string, fee: string): { name?: string; fee?: string } {
  if (name.trim().length < 2) return { name: 'Enter the area name.' };
  if (!/^\d[\d,]*(\.\d{1,2})?$/.test(fee.trim())) return { fee: 'Enter the delivery fee. Use 0 for free delivery.' };
  return {};
}

/** Preview line for the Personality screen ("Example reply"). */
export function exampleReply({ aiName, storeName, tone }: { aiName: string; storeName: string; tone: AiTone | string }): string {
  const name = aiName.trim() || 'your assistant';
  switch (tone) {
    case 'Professional':
      return `Good day, and welcome to ${storeName}. I am ${name}. How may I help you?`;
    case 'Playful':
      return `Hey hey! Welcome to ${storeName}. I'm ${name}, what are we shopping for today?`;
    case 'Pidgin-friendly':
      return `How far! Welcome to ${storeName}. Wetin you dey find today?`;
    default:
      return `Hi, welcome to ${storeName}! How can I help?`;
  }
}

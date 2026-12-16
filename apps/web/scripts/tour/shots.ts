/**
 * Shot list for the narrated demo video. Scene numbers match docs/demo_video/SCRIPT.md.
 * Seconds are estimates from the script (about 2.5 words a second plus a pause) until the
 * voiceover arrives; then each scene's seconds are set from the recording's pauses.
 */
export type Shot = { id: string; scene: number; seconds: number; fadeIn?: boolean; fadeOut?: boolean } & (
  | { kind: 'card'; title: string; sub?: string; kicker?: string; list?: string[]; logo?: boolean }
  | { kind: 'page'; path: string; scrollFrom?: number; scrollTo?: number | 'bottom'; hold?: number; ready?: string; setup?: string; theme?: 'dark' | 'light' }
  | { kind: 'demo'; from: number; to: number; theme?: 'dark' | 'light' }
);

export const SHOTS: Shot[] = [
  // 1. The problem
  { id: 's1a', scene: 1, seconds: 11, kind: 'card', kicker: 'A familiar story', title: 'You send a message. You wait for hours.', sub: 'Then you buy from someone else.' },
  { id: 's1b', scene: 1, seconds: 10, kind: 'card', kicker: 'The question', title: 'How many businesses lose customers because they cannot reply on time?' },
  // 2. What Venddly is
  { id: 's2', scene: 2, seconds: 12, kind: 'page', path: '/', scrollTo: 900, hold: 0.25 },
  // 3. Meet Zinc
  { id: 's3', scene: 3, seconds: 9, kind: 'page', path: '/features', scrollTo: 700, hold: 0.25 },
  // 4. Getting started
  { id: 's4a', scene: 4, seconds: 6, kind: 'page', path: '/onboarding/create-account', hold: 0.5 },
  { id: 's4b', scene: 4, seconds: 6, kind: 'page', path: '/onboarding/store-profile', hold: 0.5 },
  { id: 's4c', scene: 4, seconds: 11, kind: 'page', path: '/onboarding/link-whatsapp', scrollTo: 'bottom', hold: 0.3 },
  // 5. Zinc in action (scripted demo store: buyer asks, AI answers)
  { id: 's5', scene: 5, seconds: 18, kind: 'demo', from: 2_500, to: 11_500 },
  // 6. Product discovery: the catalogue Zinc searches
  { id: 's6a', scene: 6, seconds: 15, kind: 'demo', from: 11_000, to: 19_000 },
  // 7. Voice notes
  { id: 's7', scene: 7, seconds: 9, kind: 'card', kicker: 'Voice notes', title: 'Customers can just talk.', sub: 'Zinc turns a WhatsApp voice note into text with Whisper, understands it, and replies.' },
  // 8. Cart and checkout
  { id: 's8a', scene: 8, seconds: 19, kind: 'demo', from: 29_000, to: 44_000 },
  // 9. Trust: AI notice and hand-off to the owner
  { id: 's9', scene: 9, seconds: 12, kind: 'demo', from: 18_500, to: 29_000 },
  // 10. Wrap-up and tech
  { id: 's10a', scene: 10, seconds: 12, kind: 'page', path: '/app', scrollTo: 600, hold: 0.25 },
  { id: 's10b', scene: 10, seconds: 8, kind: 'page', path: '/app/insights', scrollTo: 500, hold: 0.25 },
  {
    id: 's10c', scene: 10, seconds: 18, kind: 'card', kicker: 'How it is built', title: 'Built for WhatsApp commerce',
    list: ['React web app', 'Fastify API', 'PostgreSQL with Prisma', 'WhatsApp through Baileys', 'AI on Groq (GPT-OSS)', 'Gemini and Claude as backups', 'Whisper for voice notes', 'Paystack for payments'],
  },
  // 11. Close
  { id: 's11', scene: 11, seconds: 5, kind: 'card', logo: true, title: 'Chat. Sell. Grow.', sub: 'venddly.web.app' },
];

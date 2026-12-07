/**
 * All user-facing text lives here so Pidgin (and later Yoruba, Igbo, Hausa) can be added
 * without touching components. Rules: say what happened, then what to do. No em-dashes, no emojis,
 * no raw error codes.
 */
export const copy = {
  brand: { name: 'Venddly' },
  nav: {
    home: 'Home',
    inbox: 'Inbox',
    orders: 'Orders',
    catalog: 'Catalog',
    customers: 'Customers',
    money: 'Payouts',
    plan: 'Plan and credits',
    ai: 'AI settings',
    insights: 'Insights',
    settings: 'Settings',
    guide: 'Guide',
    more: 'More',
  },
  status: {
    whatsappConnected: 'WhatsApp connected',
    whatsappPairing: 'Linking WhatsApp',
    whatsappDisconnected: 'WhatsApp disconnected. Tap to reconnect',
    aiLive: 'AI live',
    aiPaused: 'AI paused',
    aiPausedCredits: 'AI paused: low credits',
    aiOff: 'AI off',
    aiNotLive: 'AI off: not live yet',
    credits: (n: number) => `${n.toLocaleString('en-NG')} credits`,
    usage: (pct: number) => `${pct}% used`,
  },
  banners: {
    whatsappDisconnected: {
      title: 'Your WhatsApp is disconnected',
      body: 'Customers are not getting replies. Reconnect now to keep selling.',
      action: 'Reconnect',
    },
    aiPausedByCredits: {
      title: 'Your AI is paused',
      body: 'You can still reply by hand. Top up and the AI starts again straight away.',
      action: 'Top up',
    },
    inHeadroom: {
      title: 'You are past your plan',
      body: "Extra use is taken from next month's allowance.",
      action: 'Upgrade',
    },
    payoutNotSetUp: {
      title: 'Payments are off',
      body: 'Add your bank account so customers can pay you.',
      action: 'Set up payout',
    },
  },
  plans: { FREE: 'Free', STARTER: 'Starter', PRO: 'Pro', PAYG: 'Pay as you go', ENTERPRISE: 'Enterprise' },
  roles: { OWNER: 'Owner', SALES_REP: 'Sales rep', INVENTORY_MANAGER: 'Inventory manager' },
  theme: { toDark: 'Switch to dark mode', toLight: 'Switch to light mode' },
  placeholder: {
    body: 'This screen is being built from the Venddly Design file.',
  },
  errors: {
    generic: 'Something went wrong on our side. Try again, and contact support if it keeps happening.',
    offline: 'You are offline. We will try again when your connection is back.',
    notFound: 'We could not find that page.',
  },
} as const;

import { prisma } from '../src/client';

async function seed() {
  console.log('[Venddly Seed] Seeding local demo merchant store...');

  const owner = await prisma.user.upsert({
    where: { id: 'dev_owner_1' },
    update: {},
    create: {
      id: 'dev_owner_1',
      email: 'amaka@glowskin.local',
      name: 'Amaka Okafor',
      phoneNumber: '2348031234567',
    },
  });

  const store = await prisma.store.upsert({
    where: { slug: 'glowskin-lagos' },
    update: {},
    create: {
      name: 'GlowSkin Lagos',
      slug: 'glowskin-lagos',
      category: 'Skincare & Beauty',
      description: 'Natural handmade skincare, shea body butters, and custom gift boxes in Lagos.',
      aiName: 'Tola',
      aiTone: 'Friendly',
      customGreeting:
        'Hello! Welcome to GlowSkin Lagos. Are you looking to order skincare today, or is this a personal chat? Reply 1 for shop, 2 for personal.',
      chatMode: 'SMART_AUTO',
      manualPauseMinutes: 120,
      isLive: true,
      onboardingStep: 9,
      members: { create: { userId: owner.id, role: 'OWNER', acceptedAt: new Date() } },
      whatsappConnections: { create: { transport: 'BAILEYS_V7', status: 'DISCONNECTED' } },
      subscription: {
        create: {
          tier: 'PRO',
          status: 'TRIALING',
          trialEndsAt: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
          currentPeriodEnd: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000),
        },
      },
      deliveryZones: {
        create: [
          { name: 'Lekki / Victoria Island', feeKobo: 2_500 * 100, estimatedTimeText: 'Same day (2-4 hrs)', pickupAvailable: true },
          { name: 'Ikeja / Mainland', feeKobo: 3_500 * 100, estimatedTimeText: 'Next business day', pickupAvailable: false },
          { name: 'Abuja / Nationwide DHL', feeKobo: 6_000 * 100, estimatedTimeText: '2-3 business days', pickupAvailable: false },
        ],
      },
      aiRules: {
        create: [
          { triggerTopic: 'Bulk discounts', instruction: 'Offer 5% off only on orders of 5 jars or more; never exceed 5%.' },
          { triggerTopic: 'Skin allergies', instruction: 'Never give medical advice; ask the customer to patch-test first.' },
        ],
      },
      products: {
        create: [
          {
            name: 'Whipped Shea Glow Butter',
            category: 'Body Care',
            description: 'Rich unrefined shea butter whipped with sweet almond oil.',
            priceKobo: 8_500 * 100,
            stock: 24,
            variants: {
              create: [
                { label: '250ml Jar', priceKobo: 8_500 * 100, stock: 16 },
                { label: '500ml Family Jar', priceKobo: 15_000 * 100, stock: 8 },
              ],
            },
          },
          {
            name: 'Vitamin C Brightening Serum',
            category: 'Face Care',
            description: 'Daily glow serum suitable for sensitive skin.',
            priceKobo: 12_000 * 100,
            stock: 2, // intentionally low stock to demo Needs You alert
            lowStockThreshold: 3,
          },
          {
            name: 'Custom Bridal Skincare Hamper',
            category: 'Gift Boxes',
            description: 'Curated bridal hamper made to order with custom ribbon and note.',
            priceKobo: 35_000 * 100,
            stock: 0,
            isMadeToOrder: true,
            cancellationPolicy: {
              enabled: true,
              category: 'MADE_TO_ORDER',
              depositPercent: 50,
              noticeText: '50% deposit is non-refundable once hamper curation starts.',
            },
          },
        ],
      },
      creditLedgerEntries: {
        create: {
          deltaCredits: 100,
          remainingCredits: 100,
          reason: 'BONUS',
          expiresAt: new Date(Date.now() + 90 * 24 * 60 * 60 * 1000),
        },
      },
    },
  });

  console.log(`[Venddly Seed] Ready! Store "${store.name}" (${store.id}), owner: ${owner.id}`);
}

seed()
  .catch((err) => {
    console.error('[Venddly Seed] Failed:', err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

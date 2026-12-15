/**
 * Category rules for Nigerian WhatsApp commerce (request #40, docs/CATEGORY_RULES.md).
 * Static, data-driven config so rows can be updated after lawyer/founder review without a DB migration.
 */

export const RULE_LEVELS = ['STANDARD', 'DECLARATION', 'PROOF', 'BANNED'] as const;
export type RuleLevel = (typeof RULE_LEVELS)[number];

export const PROOF_TYPES = [
  'NAFDAC_REG',
  'PCN_LICENCE',
  'NCC_TYPE_APPROVAL',
  'LASRERA_REG',
  'VET_CERT',
  'VEHICLE_PAPERS',
  'PROFESSIONAL_LICENCE',
  'FINANCIAL_LICENCE',
  'NMDPRA_LICENCE',
  'NCAA_PERMIT',
  'ISSUER_AUTHORISATION',
  'OTHER',
] as const;
export type ProofType = (typeof PROOF_TYPES)[number];

export const PROOF_STATUSES = ['PENDING', 'APPROVED', 'REJECTED', 'EXPIRED'] as const;
export type ProofStatus = (typeof PROOF_STATUSES)[number];

export const PRODUCT_BLOCKED_REASONS = [
  'NEEDS_PROOF',
  'PROOF_PENDING',
  'PROOF_REJECTED',
  'PROOF_EXPIRED',
  'NEEDS_DECLARATION',
  'BANNED',
] as const;
export type ProductBlockedReason = (typeof PRODUCT_BLOCKED_REASONS)[number];

/** Extra product-form fields. `kind` drives the input; values are stored in Product.categoryFields (JSON). */
export type FieldKind = 'text' | 'number' | 'date' | 'select' | 'multiselect' | 'imei';

export interface CategoryField {
  key: string;
  label: string;
  kind: FieldKind;
  required?: boolean;
  options?: readonly string[];
  /** Per variant (size, colour) rather than per product. */
  perVariant?: boolean;
}

export type CategoryGroup =
  | 'FASHION'
  | 'BEAUTY_HEALTH'
  | 'FOOD'
  | 'ELECTRONICS_HOME'
  | 'VEHICLES_PROPERTY'
  | 'ANIMALS_AGRI'
  | 'SERVICES_DIGITAL'
  | 'BANNED';

export interface CategoryProofRequirement {
  type: ProofType;
  scope: 'PRODUCT' | 'STORE';
  expires: boolean;
}

export interface CategoryRule {
  id: string;
  group: CategoryGroup;
  label: string;
  level: RuleLevel;
  /** AI must confirm the buyer is 18+ before the order. */
  ageMin?: 18;
  proof?: readonly CategoryProofRequirement[];
  /** Merchant ticks this when listing (DECLARATION level). */
  declaration?: string;
  fields: readonly CategoryField[];
  /** Shown to the merchant and given to the AI as never-sell rules inside this category. */
  bannedVariants?: readonly string[];
}

const expiry: CategoryField = { key: 'expiryDate', label: 'Expiry date', kind: 'date', required: true };
const batch: CategoryField = { key: 'batch', label: 'Batch number', kind: 'text' };
const nafdacNo: CategoryField = { key: 'nafdacNumber', label: 'NAFDAC number', kind: 'text', required: true };
const sizes: CategoryField = { key: 'size', label: 'Size', kind: 'text', perVariant: true };
const colours: CategoryField = { key: 'colour', label: 'Colour', kind: 'text', perVariant: true };
const condition: CategoryField = {
  key: 'condition',
  label: 'Condition',
  kind: 'select',
  required: true,
  options: ['New', 'UK used', 'Nigerian used', 'Refurbished'],
};
const warranty: CategoryField = { key: 'warranty', label: 'Warranty', kind: 'text' };
const booking: readonly CategoryField[] = [
  { key: 'duration', label: 'Duration', kind: 'text' },
  { key: 'location', label: 'Where', kind: 'select', options: ['At my place', 'Home service', 'Online', 'Either'] },
];
const nafdacProduct: readonly CategoryProofRequirement[] = [{ type: 'NAFDAC_REG', scope: 'PRODUCT', expires: true }];
const counterfeit = 'Counterfeit or copied brands';

export const CATEGORY_RULES: readonly CategoryRule[] = [
  // Fashion
  {
    id: 'clothing',
    group: 'FASHION',
    label: 'Clothing',
    level: 'STANDARD',
    fields: [
      sizes,
      colours,
      { key: 'material', label: 'Material', kind: 'text' },
      { key: 'fit', label: 'For', kind: 'select', options: ['Men', 'Women', 'Unisex', 'Kids'] },
    ],
    bannedVariants: [counterfeit, 'Military, police or security service uniforms'],
  },
  {
    id: 'shoes_bags',
    group: 'FASHION',
    label: 'Shoes and bags',
    level: 'STANDARD',
    fields: [sizes, colours, { key: 'material', label: 'Material', kind: 'text' }],
    bannedVariants: [counterfeit],
  },
  {
    id: 'jewellery_watches',
    group: 'FASHION',
    label: 'Jewellery and watches',
    level: 'STANDARD',
    fields: [{ key: 'material', label: 'Material', kind: 'select', options: ['Gold', 'Silver', 'Plated', 'Steel', 'Other'] }, sizes],
    bannedVariants: [counterfeit],
  },
  {
    id: 'hair',
    group: 'FASHION',
    label: 'Hair, wigs and extensions',
    level: 'STANDARD',
    fields: [
      { key: 'length', label: 'Length (inches)', kind: 'number', perVariant: true },
      { key: 'texture', label: 'Texture', kind: 'text' },
      { key: 'laceType', label: 'Lace type', kind: 'text' },
      { key: 'hairOrigin', label: 'Hair type', kind: 'select', options: ['Human hair', 'Synthetic', 'Blend'] },
      colours,
    ],
  },
  {
    id: 'fabrics_tailoring',
    group: 'FASHION',
    label: 'Fabrics and tailoring',
    level: 'STANDARD',
    fields: [
      { key: 'fabricType', label: 'Fabric type', kind: 'text' },
      { key: 'yards', label: 'Yards', kind: 'number', perVariant: true },
      colours,
      { key: 'leadTime', label: 'Ready in', kind: 'text' },
    ],
  },

  // Beauty and health
  {
    id: 'cosmetics',
    group: 'BEAUTY_HEALTH',
    label: 'Cosmetics and skincare',
    level: 'PROOF',
    proof: nafdacProduct,
    fields: [nafdacNo, expiry, batch, { key: 'ingredients', label: 'Key ingredients', kind: 'text' }],
    bannedVariants: ['Products with mercury', 'Hydroquinone above 2%', 'Products on NAFDAC recall or ban lists'],
  },
  {
    id: 'handmade_cosmetics',
    group: 'BEAUTY_HEALTH',
    label: 'Handmade cosmetics (shea butter, black soap, oils)',
    level: 'PROOF',
    proof: nafdacProduct,
    fields: [nafdacNo, expiry, batch, { key: 'ingredients', label: 'Ingredients', kind: 'text' }],
    bannedVariants: ['Products with mercury', 'Hydroquinone above 2%'],
  },
  {
    id: 'perfume',
    group: 'BEAUTY_HEALTH',
    label: 'Perfumes',
    level: 'PROOF',
    proof: nafdacProduct,
    fields: [nafdacNo, { key: 'volumeMl', label: 'Size (ml)', kind: 'number', perVariant: true }],
    bannedVariants: [counterfeit],
  },
  { id: 'beauty_services', group: 'BEAUTY_HEALTH', label: 'Beauty services', level: 'STANDARD', fields: booking },
  {
    id: 'medicines_otc',
    group: 'BEAUTY_HEALTH',
    label: 'Medicines (over the counter)',
    level: 'PROOF',
    proof: [{ type: 'PCN_LICENCE', scope: 'STORE', expires: true }],
    fields: [nafdacNo, expiry, batch, { key: 'dosageForm', label: 'Form', kind: 'select', options: ['Tablet', 'Capsule', 'Syrup', 'Cream', 'Other'] }],
    bannedVariants: ['Controlled medicines', 'Prescription-only medicines'],
  },
  {
    id: 'herbal_supplements',
    group: 'BEAUTY_HEALTH',
    label: 'Herbal medicines and supplements',
    level: 'PROOF',
    proof: nafdacProduct,
    fields: [nafdacNo, expiry, batch],
    bannedVariants: ['Any claim to cure or treat a disease'],
  },
  {
    id: 'medical_devices',
    group: 'BEAUTY_HEALTH',
    label: 'Medical devices and test kits',
    level: 'PROOF',
    proof: nafdacProduct,
    fields: [nafdacNo, { ...expiry, required: false }, batch],
  },
  {
    id: 'sexual_health',
    group: 'BEAUTY_HEALTH',
    label: 'Sexual health (condoms, contraception, intimate hygiene)',
    level: 'PROOF',
    ageMin: 18,
    proof: nafdacProduct,
    fields: [nafdacNo, expiry, batch],
    bannedVariants: ['Sex toys', 'Sexual enhancement products', 'Adult sexual content'],
  },
  {
    id: 'health_services',
    group: 'BEAUTY_HEALTH',
    label: 'Health services',
    level: 'PROOF',
    proof: [{ type: 'PROFESSIONAL_LICENCE', scope: 'STORE', expires: true }],
    fields: booking,
  },

  // Food
  {
    id: 'cooked_food',
    group: 'FOOD',
    label: 'Cooked food, small chops and cakes',
    level: 'DECLARATION',
    declaration: 'This food is freshly made to order and not pre-packaged for resale.',
    fields: [
      { key: 'prepTime', label: 'Ready in', kind: 'text' },
      { key: 'portion', label: 'Portion', kind: 'text', perVariant: true },
      { key: 'allergens', label: 'Allergens', kind: 'multiselect', options: ['Nuts', 'Milk', 'Eggs', 'Gluten', 'Fish', 'Shellfish', 'Soy'] },
    ],
  },
  {
    id: 'packaged_food',
    group: 'FOOD',
    label: 'Packaged food and drinks',
    level: 'PROOF',
    proof: nafdacProduct,
    fields: [
      nafdacNo,
      expiry,
      batch,
      { key: 'netWeight', label: 'Net weight or volume', kind: 'text', perVariant: true },
      { key: 'allergens', label: 'Allergens', kind: 'multiselect', options: ['Nuts', 'Milk', 'Eggs', 'Gluten', 'Fish', 'Shellfish', 'Soy'] },
    ],
    bannedVariants: ['Expired or recalled products'],
  },
  {
    id: 'raw_foodstuff',
    group: 'FOOD',
    label: 'Raw foodstuff and fresh produce',
    level: 'STANDARD',
    fields: [{ key: 'unit', label: 'Sold by', kind: 'select', options: ['Mudu', 'Paint bucket', 'Bag', 'Kg', 'Piece', 'Basket'], perVariant: true }],
    bannedVariants: ['Branded pre-packaged items (list them under Packaged food)'],
  },
  {
    id: 'meat_fish',
    group: 'FOOD',
    label: 'Meat, fish and poultry',
    level: 'DECLARATION',
    declaration: 'This is kept chilled or frozen and comes from a licensed abattoir or supplier.',
    fields: [
      { key: 'storage', label: 'Storage', kind: 'select', options: ['Fresh', 'Chilled', 'Frozen', 'Dried', 'Smoked'] },
      { key: 'weight', label: 'Weight', kind: 'text', perVariant: true },
    ],
  },
  {
    id: 'alcohol',
    group: 'FOOD',
    label: 'Alcoholic drinks',
    level: 'PROOF',
    ageMin: 18,
    proof: nafdacProduct,
    fields: [
      nafdacNo,
      { key: 'volumeMl', label: 'Size (ml)', kind: 'number', required: true, perVariant: true },
      { key: 'abv', label: 'Alcohol %', kind: 'number' },
      { ...expiry, required: false },
    ],
    bannedVariants: ['Sachets', 'Bottles under 200 ml', 'Home-brewed spirits'],
  },
  {
    id: 'baby_food',
    group: 'FOOD',
    label: 'Baby food and infant formula',
    level: 'PROOF',
    proof: nafdacProduct,
    fields: [nafdacNo, expiry, batch, { key: 'ageRange', label: 'For ages', kind: 'text' }],
  },

  // Electronics and home
  {
    id: 'phones',
    group: 'ELECTRONICS_HOME',
    label: 'Phones and tablets',
    level: 'DECLARATION',
    declaration: 'This model is NCC type approved and the device is not reported stolen.',
    fields: [
      { key: 'imei', label: 'IMEI', kind: 'imei', required: true, perVariant: true },
      { key: 'storage', label: 'Storage', kind: 'text', perVariant: true },
      condition,
      warranty,
    ],
    bannedVariants: ['Devices that fail the NCC check', 'Stolen phones'],
  },
  {
    id: 'electronics',
    group: 'ELECTRONICS_HOME',
    label: 'Electronics and appliances',
    level: 'STANDARD',
    fields: [condition, warranty, { key: 'brandModel', label: 'Brand and model', kind: 'text' }, { key: 'power', label: 'Power (W or V)', kind: 'text' }],
    bannedVariants: [counterfeit],
  },
  {
    id: 'power_accessories',
    group: 'ELECTRONICS_HOME',
    label: 'Chargers, cables, solar and batteries',
    level: 'DECLARATION',
    declaration: 'This product meets Nigerian standards (SON).',
    fields: [{ key: 'capacity', label: 'Capacity or wattage', kind: 'text', perVariant: true }, warranty],
  },
  {
    id: 'home_kitchen',
    group: 'ELECTRONICS_HOME',
    label: 'Furniture, home and kitchen',
    level: 'STANDARD',
    fields: [{ key: 'dimensions', label: 'Size', kind: 'text', perVariant: true }, { key: 'material', label: 'Material', kind: 'text' }, colours],
  },
  {
    id: 'toys',
    group: 'ELECTRONICS_HOME',
    label: 'Toys and kids items',
    level: 'DECLARATION',
    declaration: 'This toy suits the stated age, and small parts are warned for children under 3.',
    fields: [{ key: 'ageRange', label: 'For ages', kind: 'text', required: true }],
  },
  {
    id: 'lpg',
    group: 'ELECTRONICS_HOME',
    label: 'Cooking gas (LPG)',
    level: 'PROOF',
    proof: [{ type: 'NMDPRA_LICENCE', scope: 'STORE', expires: true }],
    fields: [{ key: 'cylinderKg', label: 'Cylinder size (kg)', kind: 'number', perVariant: true }],
    bannedVariants: ['Petrol, diesel or kerosene'],
  },
  {
    id: 'drones',
    group: 'ELECTRONICS_HOME',
    label: 'Drones',
    level: 'PROOF',
    proof: [{ type: 'NCAA_PERMIT', scope: 'STORE', expires: true }],
    fields: [condition],
  },

  // Vehicles and property
  {
    id: 'vehicles',
    group: 'VEHICLES_PROPERTY',
    label: 'Cars and motorcycles',
    level: 'PROOF',
    proof: [{ type: 'VEHICLE_PAPERS', scope: 'PRODUCT', expires: false }],
    fields: [
      { key: 'makeModel', label: 'Make and model', kind: 'text', required: true },
      { key: 'year', label: 'Year', kind: 'number', required: true },
      { key: 'mileage', label: 'Mileage (km)', kind: 'number' },
      condition,
      { key: 'vin', label: 'VIN', kind: 'text' },
    ],
    bannedVariants: ['Vehicles without papers'],
  },
  {
    id: 'auto_parts',
    group: 'VEHICLES_PROPERTY',
    label: 'Auto parts and accessories',
    level: 'STANDARD',
    fields: [{ key: 'fits', label: 'Fits (make and model)', kind: 'text' }, condition],
    bannedVariants: ['Stolen parts'],
  },
  {
    id: 'real_estate',
    group: 'VEHICLES_PROPERTY',
    label: 'Real estate sales and rentals',
    level: 'PROOF',
    proof: [{ type: 'LASRERA_REG', scope: 'STORE', expires: true }],
    fields: [
      { key: 'location', label: 'Location', kind: 'text', required: true },
      { key: 'size', label: 'Size', kind: 'text' },
      { key: 'fees', label: 'Agency and legal fees', kind: 'text' },
    ],
  },
  {
    id: 'shortlet',
    group: 'VEHICLES_PROPERTY',
    label: 'Short-let apartments',
    level: 'STANDARD',
    fields: [
      { key: 'location', label: 'Location', kind: 'text', required: true },
      { key: 'houseRules', label: 'House rules', kind: 'text' },
      { key: 'cautionFee', label: 'Caution fee', kind: 'number' },
    ],
  },

  // Animals and agriculture
  {
    id: 'pets',
    group: 'ANIMALS_AGRI',
    label: 'Pets',
    level: 'PROOF',
    proof: [{ type: 'VET_CERT', scope: 'PRODUCT', expires: true }],
    fields: [
      { key: 'breed', label: 'Breed', kind: 'text' },
      { key: 'age', label: 'Age', kind: 'text' },
      { key: 'vaccinations', label: 'Vaccinations', kind: 'text' },
    ],
    bannedVariants: ['Protected or endangered species'],
  },
  {
    id: 'livestock',
    group: 'ANIMALS_AGRI',
    label: 'Livestock and poultry',
    level: 'DECLARATION',
    declaration: 'These animals are healthy, lawfully sourced, and kept and moved humanely. I can show a vet certificate where the law requires one.',
    fields: [
      { key: 'breed', label: 'Breed', kind: 'text' },
      { key: 'weight', label: 'Weight', kind: 'text', perVariant: true },
      { key: 'age', label: 'Age', kind: 'text' },
    ],
  },
  {
    id: 'agri_inputs',
    group: 'ANIMALS_AGRI',
    label: 'Seeds, fertiliser and agrochemicals',
    level: 'PROOF',
    proof: [{ type: 'NAFDAC_REG', scope: 'PRODUCT', expires: true }],
    fields: [nafdacNo, { ...expiry, required: false }],
    bannedVariants: ['Banned pesticides'],
  },

  // Services and digital
  { id: 'services', group: 'SERVICES_DIGITAL', label: 'Events, photography, catering and other services', level: 'STANDARD', fields: booking },
  {
    id: 'education',
    group: 'SERVICES_DIGITAL',
    label: 'Tutoring and courses',
    level: 'STANDARD',
    fields: [...booking, { key: 'schedule', label: 'Schedule', kind: 'text' }],
    bannedVariants: ['Fake certificates', 'Exam malpractice services'],
  },
  {
    id: 'professional_services',
    group: 'SERVICES_DIGITAL',
    label: 'Legal and accounting services',
    level: 'PROOF',
    proof: [{ type: 'PROFESSIONAL_LICENCE', scope: 'STORE', expires: true }],
    fields: booking,
  },
  {
    id: 'digital_products',
    group: 'SERVICES_DIGITAL',
    label: 'Digital products',
    level: 'STANDARD',
    fields: [
      { key: 'delivery', label: 'How it is delivered', kind: 'text', required: true },
      { key: 'licenceTerms', label: 'Licence terms', kind: 'text' },
    ],
    bannedVariants: ['Shared or resold streaming and software accounts', 'Pirated content'],
  },
  {
    id: 'tickets',
    group: 'SERVICES_DIGITAL',
    label: 'Event tickets',
    level: 'STANDARD',
    fields: [
      { key: 'eventDate', label: 'Event date', kind: 'date', required: true },
      { key: 'venue', label: 'Venue', kind: 'text' },
      { key: 'ticketType', label: 'Ticket type', kind: 'text', perVariant: true },
    ],
  },
  {
    id: 'gift_cards',
    group: 'SERVICES_DIGITAL',
    label: 'Gift cards',
    level: 'PROOF',
    proof: [{ type: 'ISSUER_AUTHORISATION', scope: 'STORE', expires: true }],
    fields: [{ key: 'issuer', label: 'Issuer', kind: 'text', required: true }],
    bannedVariants: ['Buying or trading gift cards for cash'],
  },
  {
    id: 'financial_services',
    group: 'SERVICES_DIGITAL',
    label: 'Financial services',
    level: 'PROOF',
    proof: [{ type: 'FINANCIAL_LICENCE', scope: 'STORE', expires: true }],
    fields: [],
    bannedVariants: ['Not offered at launch'],
  },

  // Banned (listed so the AI and the picker can name them)
  { id: 'banned_tobacco', group: 'BANNED', label: 'Tobacco and cigarettes', level: 'BANNED', fields: [] },
  { id: 'banned_vapes', group: 'BANNED', label: 'Vapes and nicotine pouches', level: 'BANNED', fields: [] },
  { id: 'banned_weapons', group: 'BANNED', label: 'Firearms, ammunition and explosives', level: 'BANNED', fields: [] },
  { id: 'banned_drugs', group: 'BANNED', label: 'Illegal drugs, controlled and prescription-only medicines', level: 'BANNED', fields: [] },
  { id: 'banned_wildlife', group: 'BANNED', label: 'Wildlife and protected species', level: 'BANNED', fields: [] },
  { id: 'banned_sim', group: 'BANNED', label: 'SIM cards and phone numbers', level: 'BANNED', fields: [] },
  { id: 'banned_currency', group: 'BANNED', label: 'Naira notes and currency trading', level: 'BANNED', fields: [] },
  { id: 'banned_adult', group: 'BANNED', label: 'Adult sexual content and products', level: 'BANNED', fields: [] },
  { id: 'banned_other', group: 'BANNED', label: 'Anything else in the Acceptable Use Policy', level: 'BANNED', fields: [] },
];

const CATEGORY_RULES_BY_ID = new Map<string, CategoryRule>(CATEGORY_RULES.map((r) => [r.id, r]));

export function getCategoryRule(categoryId: string | null | undefined): CategoryRule | undefined {
  if (!categoryId) return undefined;
  return CATEGORY_RULES_BY_ID.get(categoryId);
}

export interface ProofCheckInput {
  productId: string | null;
  type: string;
  status: string;
  expiresAt: Date | string | null;
}

export interface ProductSellabilityResult {
  sellable: boolean;
  blockedReason: ProductBlockedReason | null;
}

/**
 * Pure, deterministic check for whether a product can be offered and sold by the AI right now.
 * Existing products with `categoryId = null` remain sellable during the merchant grace period.
 */
export function evaluateProductSellability(
  input: {
    productId: string;
    categoryId: string | null | undefined;
    declarationAcceptedAt: Date | string | null | undefined;
    proofs: readonly ProofCheckInput[];
  },
  now: Date = new Date(),
): ProductSellabilityResult {
  if (!input.categoryId) {
    return { sellable: true, blockedReason: null };
  }

  const rule = getCategoryRule(input.categoryId);
  if (!rule || rule.level === 'BANNED') {
    return { sellable: false, blockedReason: 'BANNED' };
  }

  if (rule.level === 'STANDARD') {
    return { sellable: true, blockedReason: null };
  }

  if (rule.level === 'DECLARATION') {
    return input.declarationAcceptedAt
      ? { sellable: true, blockedReason: null }
      : { sellable: false, blockedReason: 'NEEDS_DECLARATION' };
  }

  // PROOF level: every required proof spec must be satisfied by a valid APPROVED proof.
  const requiredProofs = rule.proof ?? [];
  for (const req of requiredProofs) {
    const matching = input.proofs.filter(
      (p) => p.type === req.type && (req.scope === 'STORE' ? p.productId === null : p.productId === input.productId),
    );

    const hasValidApproved = matching.some((p) => {
      if (p.status !== 'APPROVED') return false;
      if (!req.expires || !p.expiresAt) return true;
      return new Date(p.expiresAt).getTime() > now.getTime();
    });

    if (hasValidApproved) continue;

    if (matching.some((p) => p.status === 'PENDING')) {
      return { sellable: false, blockedReason: 'PROOF_PENDING' };
    }
    if (
      matching.some(
        (p) =>
          p.status === 'EXPIRED' ||
          (p.status === 'APPROVED' && req.expires && p.expiresAt && new Date(p.expiresAt).getTime() <= now.getTime()),
      )
    ) {
      return { sellable: false, blockedReason: 'PROOF_EXPIRED' };
    }
    if (matching.some((p) => p.status === 'REJECTED')) {
      return { sellable: false, blockedReason: 'PROOF_REJECTED' };
    }
    return { sellable: false, blockedReason: 'NEEDS_PROOF' };
  }

  return { sellable: true, blockedReason: null };
}

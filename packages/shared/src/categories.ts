/**
 * Category rules for Nigerian WhatsApp commerce (requests #40, #41, #43, #44, #45 + lawyer category clearance).
 * Static, versioned, data-driven config so rows can be updated after legal sign-off without a DB migration.
 */

export const CATEGORY_POLICY_VERSION = '2026-12-15.2';

export const RULE_LEVELS = ['STANDARD', 'DECLARATION', 'PROOF', 'BANNED'] as const;
export type RuleLevel = (typeof RULE_LEVELS)[number];

export const RULE_BASES = ['LAW', 'REGULATED', 'PLATFORM'] as const;
export type RuleBasis = (typeof RULE_BASES)[number];

export const CATEGORY_LEGAL_STATUSES = ['CLEARED', 'PENDING_LEGAL'] as const;
export type CategoryLegalStatus = (typeof CATEGORY_LEGAL_STATUSES)[number];

export const PROOF_TYPES = [
  'NAFDAC_REG',
  'NAFDAC_FACILITY',
  'PCN_LICENCE',
  'NCC_SI_CLASS_LICENCE',
  'NCC_SI_MAJOR_LICENCE',
  'NCC_TYPE_APPROVAL',
  'NCC_DEVICE_VERIFICATION',
  'EHA_PERMIT',
  'TRADER_REG',
  'EHA_VEHICLE_APPROVAL',
  'DVS_REG',
  'FARM_REG',
  'VET_MOVEMENT_PERMIT',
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

export const PROOF_TYPE_LABELS: Record<ProofType, string> = {
  NAFDAC_REG: 'NAFDAC registration',
  NAFDAC_FACILITY: 'NAFDAC micro-scale facility approval',
  PCN_LICENCE: 'Pharmacy Council (PCN) licence',
  NCC_SI_CLASS_LICENCE: 'NCC Sales and Installation licence (Class / small retailer)',
  NCC_SI_MAJOR_LICENCE: 'NCC Sales and Installation licence (Major dealer / importer)',
  NCC_TYPE_APPROVAL: 'NCC device model type approval',
  NCC_DEVICE_VERIFICATION: 'NCC device verification (IMEI)',
  EHA_PERMIT: 'Environmental Health Authority (EHA) premises permit',
  TRADER_REG: 'Market-stall or trader registration',
  EHA_VEHICLE_APPROVAL: 'EHA approved food transport vehicle permit',
  DVS_REG: 'State Director of Veterinary Services (DVS) registration',
  FARM_REG: 'Commercial animal farm or hatchery registration',
  VET_MOVEMENT_PERMIT: 'Veterinary movement and loading permit',
  LASRERA_REG: 'LASRERA registration',
  VET_CERT: 'Veterinary health certificate',
  VEHICLE_PAPERS: 'Vehicle papers',
  PROFESSIONAL_LICENCE: 'Professional licence',
  FINANCIAL_LICENCE: 'Financial services licence',
  NMDPRA_LICENCE: 'NMDPRA licence',
  NCAA_PERMIT: 'NCAA drone permit',
  ISSUER_AUTHORISATION: 'Issuer authorisation',
  OTHER: 'Supporting document',
};

export function getProofTypeLabel(type: string): string {
  return (PROOF_TYPE_LABELS as Record<string, string>)[type] ?? type;
}

export const PROOF_STATUSES = ['AWAITING_REVIEW', 'VERIFIED_FOR_LISTING', 'REJECTED', 'EXPIRED'] as const;
export type ProofStatus = (typeof PROOF_STATUSES)[number];

export const PRODUCT_BLOCKED_REASONS = [
  'CATEGORY_NOT_OPEN',
  'NEEDS_CATEGORY',
  'NEEDS_PROOF',
  'PROOF_PENDING',
  'PROOF_REJECTED',
  'PROOF_EXPIRED',
  'NEEDS_DECLARATION',
  'BANNED',
] as const;
export type ProductBlockedReason = (typeof PRODUCT_BLOCKED_REASONS)[number];

/** Default 30-day grace period end for legacy products without a categoryId (overridable via CATEGORY_GRACE_ENDS_AT). */
export const CATEGORY_GRACE_PERIOD_ENDS_AT = '2027-01-14T23:59:59Z';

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
  /** Optional alternative proof types that satisfy this same requirement (e.g. NCC Class OR Major licence). */
  oneOf?: readonly ProofType[];
  scope: 'PRODUCT' | 'STORE' | 'CONSIGNMENT';
  expires: boolean;
  /** Optional or conditional proof (e.g. commercial farm reg, transport vehicle, interstate consignment permit). */
  optional?: boolean;
}

export interface CategoryRule {
  id: string;
  group: CategoryGroup;
  label: string;
  level: RuleLevel;
  /** Whether a restriction is by Nigerian law, regulated with proof, or Venddly's platform policy. */
  basis: RuleBasis;
  /** System-enforced allowlist: PENDING_LEGAL categories cannot be listed or offered by the AI. */
  legalStatus: CategoryLegalStatus;
  /** AI must confirm the buyer is 18+ before the order. */
  ageMin?: 18;
  /** Delivery is restricted to the seller's own state (e.g. livestock until consignment movement permits exist). */
  inStateOnly?: boolean;
  proof?: readonly CategoryProofRequirement[];
  /** Merchant ticks this when listing (DECLARATION level, or additional seller confirmation). */
  declaration?: string;
  /** Optional guidance note shown to the merchant when picking this category. */
  note?: string;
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
const supplierName: CategoryField = { key: 'supplierName', label: 'Supplier or manufacturer name', kind: 'text', required: true };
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
    basis: 'PLATFORM',
    legalStatus: 'CLEARED',
    fields: [
      sizes,
      colours,
      { key: 'material', label: 'Material', kind: 'text' },
      { key: 'fit', label: 'For', kind: 'select', options: ['Men', 'Women', 'Unisex', 'Kids'] },
    ],
    bannedVariants: [counterfeit],
  },
  {
    id: 'shoes_bags',
    group: 'FASHION',
    label: 'Shoes and bags',
    level: 'STANDARD',
    basis: 'PLATFORM',
    legalStatus: 'CLEARED',
    fields: [sizes, colours, { key: 'material', label: 'Material', kind: 'text' }],
    bannedVariants: [counterfeit],
  },
  {
    id: 'jewellery_watches',
    group: 'FASHION',
    label: 'Jewellery and watches',
    level: 'STANDARD',
    basis: 'PLATFORM',
    legalStatus: 'CLEARED',
    fields: [{ key: 'material', label: 'Material', kind: 'select', options: ['Gold', 'Silver', 'Plated', 'Steel', 'Other'] }, sizes],
    bannedVariants: [counterfeit],
  },
  {
    id: 'hair',
    group: 'FASHION',
    label: 'Hair, wigs and extensions',
    level: 'STANDARD',
    basis: 'PLATFORM',
    legalStatus: 'CLEARED',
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
    basis: 'PLATFORM',
    legalStatus: 'CLEARED',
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
    basis: 'REGULATED',
    legalStatus: 'CLEARED',
    proof: nafdacProduct,
    fields: [nafdacNo, expiry, batch, { key: 'ingredients', label: 'Key ingredients', kind: 'text' }],
    bannedVariants: ['Products with mercury', 'Prohibited bleaching agents (NAFDAC 2019 Regulations)', 'Products on NAFDAC recall or ban lists'],
  },
  {
    id: 'handmade_cosmetics',
    group: 'BEAUTY_HEALTH',
    label: 'Handmade cosmetics (shea butter, black soap, oils)',
    level: 'PROOF',
    basis: 'REGULATED',
    legalStatus: 'CLEARED',
    proof: [
      { type: 'NAFDAC_FACILITY', scope: 'STORE', expires: true },
      { type: 'NAFDAC_REG', scope: 'PRODUCT', expires: true },
    ],
    note: 'Micro-scale and small-scale producers still need NAFDAC facility approval and product registration.',
    fields: [nafdacNo, expiry, batch, { key: 'ingredients', label: 'Ingredients', kind: 'text' }],
    bannedVariants: ['Products with mercury', 'Prohibited bleaching agents (NAFDAC 2019 Regulations)'],
  },
  {
    id: 'perfume',
    group: 'BEAUTY_HEALTH',
    label: 'Perfumes',
    level: 'PROOF',
    basis: 'REGULATED',
    legalStatus: 'PENDING_LEGAL',
    proof: nafdacProduct,
    fields: [nafdacNo, { key: 'volumeMl', label: 'Size (ml)', kind: 'number', perVariant: true }],
    bannedVariants: [counterfeit],
  },
  {
    id: 'beauty_services',
    group: 'BEAUTY_HEALTH',
    label: 'Beauty services',
    level: 'STANDARD',
    basis: 'PLATFORM',
    legalStatus: 'CLEARED',
    fields: booking,
  },
  {
    id: 'medicines_otc',
    group: 'BEAUTY_HEALTH',
    label: 'Medicines (over the counter)',
    level: 'BANNED',
    basis: 'PLATFORM',
    legalStatus: 'CLEARED',
    note: 'Not allowed on Venddly at launch while Electronic Pharmacy Regulations 2026 requirements are under review.',
    fields: [nafdacNo, expiry, batch, { key: 'dosageForm', label: 'Form', kind: 'select', options: ['Tablet', 'Capsule', 'Syrup', 'Cream', 'Other'] }],
    bannedVariants: ['Controlled medicines', 'Prescription-only medicines'],
  },
  {
    id: 'herbal_supplements',
    group: 'BEAUTY_HEALTH',
    label: 'Herbal medicines and supplements',
    level: 'PROOF',
    basis: 'REGULATED',
    legalStatus: 'CLEARED',
    proof: nafdacProduct,
    fields: [nafdacNo, expiry, batch],
    bannedVariants: ['Any claim to cure or treat a disease'],
  },
  {
    id: 'medical_devices',
    group: 'BEAUTY_HEALTH',
    label: 'Medical devices and test kits',
    level: 'PROOF',
    basis: 'REGULATED',
    legalStatus: 'CLEARED',
    proof: nafdacProduct,
    fields: [nafdacNo, { ...expiry, required: false }, batch],
  },
  {
    id: 'sexual_health',
    group: 'BEAUTY_HEALTH',
    label: 'Sexual health (condoms, contraception, intimate hygiene)',
    level: 'PROOF',
    basis: 'REGULATED',
    legalStatus: 'CLEARED',
    ageMin: 18,
    proof: nafdacProduct,
    fields: [nafdacNo, expiry, batch],
    bannedVariants: ['Sex toys', 'Sexual enhancement products', 'Anything sold in a sexual way'],
  },
  {
    id: 'health_services',
    group: 'BEAUTY_HEALTH',
    label: 'Health services',
    level: 'PROOF',
    basis: 'REGULATED',
    legalStatus: 'PENDING_LEGAL',
    proof: [{ type: 'PROFESSIONAL_LICENCE', scope: 'STORE', expires: true }],
    fields: booking,
  },

  // Food
  {
    id: 'cooked_food',
    group: 'FOOD',
    label: 'Cooked food, small chops and cakes',
    level: 'DECLARATION',
    basis: 'REGULATED',
    legalStatus: 'CLEARED',
    declaration: "Freshly made to order for eating soon, not packaged for resale, and I follow the food hygiene rules that apply to me, including my state's rules.",
    fields: [
      { key: 'prepTime', label: 'Ready in', kind: 'text' },
      { key: 'portion', label: 'Portion', kind: 'text', perVariant: true },
      { key: 'allergens', label: 'Allergens', kind: 'multiselect', options: ['Nuts', 'Milk', 'Eggs', 'Gluten', 'Fish', 'Shellfish', 'Soy'] },
    ],
  },
  {
    id: 'packaged_food',
    group: 'FOOD',
    label: 'Packaged and processed food and drinks',
    level: 'PROOF',
    basis: 'REGULATED',
    legalStatus: 'CLEARED',
    proof: nafdacProduct,
    note: 'Includes processed staples (garri, milled rice, flour, ground pepper). Home and micro-scale producers still need NAFDAC registration.',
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
    id: 'raw_produce',
    group: 'FOOD',
    label: 'Raw, unprocessed produce (fruits, vegetables, raw beans)',
    level: 'PROOF',
    basis: 'REGULATED',
    legalStatus: 'CLEARED',
    proof: [
      { type: 'EHA_PERMIT', scope: 'STORE', expires: true },
      { type: 'TRADER_REG', scope: 'STORE', expires: true, optional: true },
      { type: 'EHA_VEHICLE_APPROVAL', scope: 'STORE', expires: true, optional: true },
    ],
    declaration: 'These products are raw and unprocessed, stored properly and protected from contamination.',
    note: 'For genuinely raw, unprocessed produce only. Processed food (garri, milled or parboiled rice, flour, ground pepper) must be listed under Packaged and processed food with NAFDAC registration.',
    fields: [{ key: 'unit', label: 'Sold by', kind: 'select', options: ['Mudu', 'Paint bucket', 'Bag', 'Kg', 'Piece', 'Basket'], perVariant: true }],
    bannedVariants: ['Processed foods such as garri, milled or parboiled rice, flour or ground pepper (list under Packaged food)'],
  },
  {
    id: 'meat_fish',
    group: 'FOOD',
    label: 'Meat, fish and poultry',
    level: 'DECLARATION',
    basis: 'REGULATED',
    legalStatus: 'PENDING_LEGAL',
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
    level: 'BANNED',
    basis: 'PLATFORM',
    legalStatus: 'CLEARED',
    note: 'Not allowed on Venddly at launch pending age-verification and state liquor licensing review.',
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
    basis: 'REGULATED',
    legalStatus: 'PENDING_LEGAL',
    proof: nafdacProduct,
    fields: [nafdacNo, expiry, batch, { key: 'ageRange', label: 'For ages', kind: 'text' }],
  },

  // Electronics and home
  {
    id: 'phones',
    group: 'ELECTRONICS_HOME',
    label: 'Phones and tablets',
    level: 'PROOF',
    basis: 'REGULATED',
    legalStatus: 'CLEARED',
    proof: [
      { type: 'NCC_SI_CLASS_LICENCE', oneOf: ['NCC_SI_CLASS_LICENCE', 'NCC_SI_MAJOR_LICENCE'], scope: 'STORE', expires: true },
      { type: 'NCC_TYPE_APPROVAL', scope: 'PRODUCT', expires: false },
      { type: 'NCC_DEVICE_VERIFICATION', scope: 'PRODUCT', expires: false },
    ],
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
    level: 'DECLARATION',
    basis: 'REGULATED',
    legalStatus: 'CLEARED',
    declaration: 'These goods are genuine, lawfully sourced, meet applicable safety standards, are not recalled or stolen, and their condition is accurately disclosed.',
    fields: [
      supplierName,
      { key: 'brand', label: 'Brand', kind: 'text' },
      { key: 'model', label: 'Model', kind: 'text' },
      { key: 'serialOrBatch', label: 'Serial or batch number', kind: 'text' },
      { key: 'condition', label: 'Condition', kind: 'select', required: true, options: ['New', 'Used', 'Refurbished', 'Reconditioned'] },
      warranty,
    ],
    bannedVariants: [counterfeit, 'Recalled or unsafe appliances'],
  },
  {
    id: 'power_accessories',
    group: 'ELECTRONICS_HOME',
    label: 'Chargers, cables, solar and batteries',
    level: 'DECLARATION',
    basis: 'REGULATED',
    legalStatus: 'PENDING_LEGAL',
    declaration: 'This product meets Nigerian standards (SON).',
    fields: [{ key: 'capacity', label: 'Capacity or wattage', kind: 'text', perVariant: true }, warranty],
  },
  {
    id: 'home_kitchen',
    group: 'ELECTRONICS_HOME',
    label: 'Furniture, home and kitchen',
    level: 'STANDARD',
    basis: 'PLATFORM',
    legalStatus: 'CLEARED',
    fields: [{ key: 'dimensions', label: 'Size', kind: 'text', perVariant: true }, { key: 'material', label: 'Material', kind: 'text' }, colours],
  },
  {
    id: 'toys',
    group: 'ELECTRONICS_HOME',
    label: 'Toys and kids items',
    level: 'DECLARATION',
    basis: 'REGULATED',
    legalStatus: 'CLEARED',
    declaration: 'These toys are genuine, lawfully sourced, safe for the stated age, and all safety warnings and small-parts hazards are disclosed.',
    fields: [
      supplierName,
      { key: 'ageRecommendation', label: 'Age recommendation', kind: 'text', required: true },
      { key: 'smallParts', label: 'Contains small parts?', kind: 'select', required: true, options: ['Yes', 'No'] },
      { key: 'warnings', label: 'Safety warnings', kind: 'text' },
    ],
  },
  {
    id: 'lpg',
    group: 'ELECTRONICS_HOME',
    label: 'Cooking gas (LPG)',
    level: 'PROOF',
    basis: 'REGULATED',
    legalStatus: 'PENDING_LEGAL',
    proof: [{ type: 'NMDPRA_LICENCE', scope: 'STORE', expires: true }],
    fields: [{ key: 'cylinderKg', label: 'Cylinder size (kg)', kind: 'number', perVariant: true }],
    bannedVariants: ['Petrol, diesel or kerosene'],
  },
  {
    id: 'drones',
    group: 'ELECTRONICS_HOME',
    label: 'Drones',
    level: 'PROOF',
    basis: 'REGULATED',
    legalStatus: 'PENDING_LEGAL',
    proof: [{ type: 'NCAA_PERMIT', scope: 'STORE', expires: true }],
    fields: [condition],
  },

  // Vehicles and property
  {
    id: 'vehicles',
    group: 'VEHICLES_PROPERTY',
    label: 'Cars and motorcycles',
    level: 'PROOF',
    basis: 'REGULATED',
    legalStatus: 'PENDING_LEGAL',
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
    basis: 'PLATFORM',
    legalStatus: 'CLEARED',
    fields: [{ key: 'fits', label: 'Fits (make and model)', kind: 'text' }, condition],
    bannedVariants: ['Stolen parts'],
  },
  {
    id: 'real_estate',
    group: 'VEHICLES_PROPERTY',
    label: 'Real estate sales and rentals',
    level: 'PROOF',
    basis: 'REGULATED',
    legalStatus: 'PENDING_LEGAL',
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
    basis: 'PLATFORM',
    legalStatus: 'PENDING_LEGAL',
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
    basis: 'REGULATED',
    legalStatus: 'PENDING_LEGAL',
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
    level: 'PROOF',
    basis: 'REGULATED',
    legalStatus: 'CLEARED',
    inStateOnly: true,
    proof: [
      { type: 'DVS_REG', scope: 'STORE', expires: true },
      { type: 'FARM_REG', scope: 'STORE', expires: true, optional: true },
      { type: 'VET_MOVEMENT_PERMIT', scope: 'CONSIGNMENT', expires: false, optional: true },
    ],
    declaration: 'These animals are lawfully sourced, handled humanely in line with animal welfare rules, and free of known infectious disease.',
    note: 'Requires State DVS registration. Delivery is currently limited to your own state because interstate livestock shipments require a consignment veterinary movement permit.',
    fields: [
      { key: 'breed', label: 'Breed', kind: 'text' },
      { key: 'weight', label: 'Weight', kind: 'text', perVariant: true },
      { key: 'age', label: 'Age', kind: 'text' },
    ],
  },
  {
    id: 'aquaculture',
    group: 'ANIMALS_AGRI',
    label: 'Aquaculture and fish farming',
    level: 'PROOF',
    basis: 'REGULATED',
    legalStatus: 'PENDING_LEGAL',
    proof: [
      { type: 'DVS_REG', scope: 'STORE', expires: true },
      { type: 'FARM_REG', scope: 'STORE', expires: true },
    ],
    fields: [{ key: 'species', label: 'Species', kind: 'text' }, { key: 'weight', label: 'Weight', kind: 'text', perVariant: true }],
  },
  {
    id: 'agri_inputs',
    group: 'ANIMALS_AGRI',
    label: 'Seeds, fertiliser and agrochemicals',
    level: 'PROOF',
    basis: 'REGULATED',
    legalStatus: 'PENDING_LEGAL',
    proof: nafdacProduct,
    fields: [nafdacNo, { ...expiry, required: false }],
    bannedVariants: ['Banned pesticides'],
  },

  // Services and digital
  {
    id: 'services',
    group: 'SERVICES_DIGITAL',
    label: 'Events, photography, catering and other services',
    level: 'STANDARD',
    basis: 'PLATFORM',
    legalStatus: 'CLEARED',
    fields: booking,
  },
  {
    id: 'education',
    group: 'SERVICES_DIGITAL',
    label: 'Tutoring and courses',
    level: 'STANDARD',
    basis: 'PLATFORM',
    legalStatus: 'CLEARED',
    fields: [...booking, { key: 'schedule', label: 'Schedule', kind: 'text' }],
    bannedVariants: ['Fake certificates', 'Exam malpractice services'],
  },
  {
    id: 'professional_services',
    group: 'SERVICES_DIGITAL',
    label: 'Legal and accounting services',
    level: 'PROOF',
    basis: 'REGULATED',
    legalStatus: 'PENDING_LEGAL',
    proof: [{ type: 'PROFESSIONAL_LICENCE', scope: 'STORE', expires: true }],
    fields: booking,
  },
  {
    id: 'digital_products',
    group: 'SERVICES_DIGITAL',
    label: 'Digital products',
    level: 'STANDARD',
    basis: 'PLATFORM',
    legalStatus: 'CLEARED',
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
    basis: 'PLATFORM',
    legalStatus: 'CLEARED',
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
    basis: 'REGULATED',
    legalStatus: 'CLEARED',
    proof: [{ type: 'ISSUER_AUTHORISATION', scope: 'STORE', expires: true }],
    fields: [{ key: 'issuer', label: 'Issuer', kind: 'text', required: true }],
    bannedVariants: ['Buying or trading gift cards for cash'],
  },
  {
    id: 'financial_services',
    group: 'SERVICES_DIGITAL',
    label: 'Financial services',
    level: 'PROOF',
    basis: 'REGULATED',
    legalStatus: 'PENDING_LEGAL',
    proof: [{ type: 'FINANCIAL_LICENCE', scope: 'STORE', expires: true }],
    fields: [],
    bannedVariants: ['Not offered at launch'],
  },

  // Banned (listed so the AI and the picker can name them and distinguish LAW vs PLATFORM)
  { id: 'banned_tobacco', group: 'BANNED', label: 'Tobacco and cigarettes', level: 'BANNED', basis: 'LAW', legalStatus: 'CLEARED', fields: [] },
  { id: 'banned_vapes', group: 'BANNED', label: 'Vapes and nicotine pouches', level: 'BANNED', basis: 'PLATFORM', legalStatus: 'CLEARED', fields: [] },
  { id: 'banned_weapons', group: 'BANNED', label: 'Firearms, ammunition and explosives', level: 'BANNED', basis: 'LAW', legalStatus: 'CLEARED', fields: [] },
  { id: 'banned_drugs', group: 'BANNED', label: 'Illegal drugs, controlled and prescription-only medicines', level: 'BANNED', basis: 'LAW', legalStatus: 'CLEARED', fields: [] },
  { id: 'banned_wildlife', group: 'BANNED', label: 'Wildlife and protected species', level: 'BANNED', basis: 'LAW', legalStatus: 'CLEARED', fields: [] },
  { id: 'banned_uniforms', group: 'BANNED', label: 'Official military and police uniforms, insignia and badges', level: 'BANNED', basis: 'LAW', legalStatus: 'CLEARED', fields: [] },
  { id: 'banned_sim', group: 'BANNED', label: 'SIM cards and phone numbers', level: 'BANNED', basis: 'PLATFORM', legalStatus: 'CLEARED', fields: [] },
  { id: 'banned_currency', group: 'BANNED', label: 'Naira notes and currency trading', level: 'BANNED', basis: 'LAW', legalStatus: 'CLEARED', fields: [] },
  { id: 'banned_adult', group: 'BANNED', label: 'Sex toys, sexual enhancement and adult content', level: 'BANNED', basis: 'PLATFORM', legalStatus: 'CLEARED', fields: [] },
  { id: 'banned_other', group: 'BANNED', label: 'Anything else in the Acceptable Use Policy', level: 'BANNED', basis: 'PLATFORM', legalStatus: 'CLEARED', fields: [] },
];

const CATEGORY_RULES_BY_ID = new Map<string, CategoryRule>(CATEGORY_RULES.map((r) => [r.id, r]));

export function getCategoryRule(categoryId: string | null | undefined): CategoryRule | undefined {
  if (!categoryId) return undefined;
  return CATEGORY_RULES_BY_ID.get(categoryId);
}

export interface ProofCheckInput {
  productId: string | null;
  type: string;
  number?: string | null;
  status: string;
  expiresAt: Date | string | null;
}

export interface ProductSellabilityResult {
  sellable: boolean;
  blockedReason: ProductBlockedReason | null;
}

function isVerifiedStatus(status: string): boolean {
  return status === 'VERIFIED_FOR_LISTING';
}

function isAwaitingStatus(status: string): boolean {
  return status === 'AWAITING_REVIEW' || status === 'PENDING';
}

/**
 * Pure, deterministic system-level allowlist check for whether a product can be offered and sold by the AI right now.
 * - `PENDING_LEGAL` categories are strictly blocked (`CATEGORY_NOT_OPEN`).
 * - `BANNED` categories are strictly blocked (`BANNED`).
 * - Existing products with `categoryId = null` remain sellable until `gracePeriodEndsAt`.
 */
export function evaluateProductSellability(
  input: {
    productId: string;
    categoryId: string | null | undefined;
    declarationAcceptedAt: Date | string | null | undefined;
    proofs: readonly ProofCheckInput[];
  },
  now: Date = new Date(),
  gracePeriodEndsAt: Date | string | null = CATEGORY_GRACE_PERIOD_ENDS_AT,
): ProductSellabilityResult {
  if (!input.categoryId) {
    if (gracePeriodEndsAt && now.getTime() > new Date(gracePeriodEndsAt).getTime()) {
      return { sellable: false, blockedReason: 'NEEDS_CATEGORY' };
    }
    return { sellable: true, blockedReason: null };
  }

  const rule = getCategoryRule(input.categoryId);
  if (!rule || rule.level === 'BANNED') {
    return { sellable: false, blockedReason: 'BANNED' };
  }

  if (rule.legalStatus === 'PENDING_LEGAL') {
    return { sellable: false, blockedReason: 'CATEGORY_NOT_OPEN' };
  }

  if (rule.level === 'STANDARD') {
    return { sellable: true, blockedReason: null };
  }

  if (rule.level === 'DECLARATION') {
    return input.declarationAcceptedAt
      ? { sellable: true, blockedReason: null }
      : { sellable: false, blockedReason: 'NEEDS_DECLARATION' };
  }

  // PROOF level: every non-optional required proof spec must be satisfied by a valid VERIFIED_FOR_LISTING proof.
  const requiredProofs = (rule.proof ?? []).filter((req) => !req.optional && req.scope !== 'CONSIGNMENT');
  for (const req of requiredProofs) {
    const allowedTypes = req.oneOf ?? [req.type];
    const matching = input.proofs.filter(
      (p) => allowedTypes.includes(p.type as ProofType) && (req.scope === 'STORE' ? p.productId === null : p.productId === input.productId),
    );

    const hasValidVerified = matching.some((p) => {
      if (!isVerifiedStatus(p.status)) return false;
      if (!req.expires || !p.expiresAt) return true;
      return new Date(p.expiresAt).getTime() > now.getTime();
    });

    if (hasValidVerified) continue;

    if (matching.some((p) => isAwaitingStatus(p.status))) {
      return { sellable: false, blockedReason: 'PROOF_PENDING' };
    }
    if (
      matching.some(
        (p) =>
          p.status === 'EXPIRED' ||
          (isVerifiedStatus(p.status) && req.expires && p.expiresAt && new Date(p.expiresAt).getTime() <= now.getTime()),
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

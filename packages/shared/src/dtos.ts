import type {
  AiOffReason,
  ConsentDocumentType,
  ConversationState,
  OrderStatus,
  PlanConfig,
  PlanTier,
  StoreRole,
  WhatsAppStatus,
} from './constants';

export interface Paginated<T> {
  items: T[];
  nextCursor: string | null;
}

export interface MeStore {
  id: string;
  name: string;
  slug: string;
  role: StoreRole;
  isLive: boolean;
  onboardingStep: number;
}

export interface PendingConsentDto {
  documentType: ConsentDocumentType;
  requiredVersion: string;
}

export interface MeResponse {
  user: {
    id: string;
    email: string;
    name: string | null;
    phoneNumber: string | null;
    marketingOptIn: boolean;
  };
  stores: MeStore[];
  pendingConsents: PendingConsentDto[];
}

export interface WhatsAppStatusResponse {
  status: WhatsAppStatus;
  phoneNumber: string | null;
  qrCode: string | null;
  pairingCode: string | null;
  lastConnectedAt: string | null;
  contactSyncDone: boolean;
}

export interface StatusStripResponse {
  whatsappStatus: WhatsAppStatus;
  aiLive: boolean;
  aiOffReason: AiOffReason | null;
  planTier: PlanTier;
  usagePercent: number | null;
  creditsRemaining: number;
  inHeadroom: boolean;
  pendingHandoffs: number;
  payoutVerified: boolean;
}

export type NeedsYouType = 'HANDOFF' | 'REFUND_REQUEST' | 'LOW_STOCK' | 'ORDER_APPROVAL' | 'DISPUTE';

export interface NeedsYouItem {
  type: NeedsYouType;
  title: string;
  detail?: string;
  entityId: string;
  createdAt: string;
}

export interface SetupChecklistItem {
  id: string;
  label: string;
  done: boolean;
}

export interface RecentChat {
  conversationId: string;
  customerName: string;
  lastMessagePreview: string;
  stateLabel: string;
  orderTotalKobo: number | null;
  updatedAt: string;
}

export interface HomeResponse {
  todaySalesKobo: number;
  todayOrdersCount: number;
  needsYou: NeedsYouItem[];
  setupChecklist: SetupChecklistItem[];
  recentChats: RecentChat[];
  latestBriefing: { summary: string; createdAt: string } | null;
}

export interface PublicOrderItem {
  name: string;
  variantLabel: string | null;
  quantity: number;
  unitPriceKobo: number;
}

export interface PublicOrderResponse {
  orderNumber: string;
  storeName: string;
  status: OrderStatus;
  items: PublicOrderItem[];
  subtotalKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
  paidAt: string | null;
  deliveryAddress: string | null;
  soldByLabel: string;
}

export interface ProductVariantDto {
  id: string;
  productId: string;
  label: string;
  sku: string | null;
  priceKobo: number;
  stock: number;
  reservedStock: number;
}

export interface ProductWithVariants {
  id: string;
  storeId: string;
  name: string;
  description: string | null;
  category: string | null;
  priceKobo: number;
  stock: number;
  reservedStock: number;
  soldCount: number;
  lowStockThreshold: number;
  isMadeToOrder: boolean;
  isActive: boolean;
  imageUrls: string[];
  cancellationPolicy: unknown;
  variants: ProductVariantDto[];
  createdAt: string;
  updatedAt: string;
}

export interface DeliveryZoneDto {
  id: string;
  storeId: string;
  name: string;
  feeKobo: number;
  estimatedTimeText: string | null;
  freeDeliveryThresholdKobo: number | null;
  pickupAvailable: boolean;
}

export interface AiRuleDto {
  id: string;
  storeId: string;
  triggerTopic: string;
  instruction: string;
  sourceMessageId: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface MessageDto {
  id: string;
  conversationId: string;
  sender: 'BUYER' | 'AI' | 'MERCHANT' | 'SYSTEM';
  content: string;
  mediaUrl: string | null;
  mediaType: string | null;
  feedback: 'UP' | 'DOWN' | null;
  createdAt: string;
}

export interface ConversationSummary {
  id: string;
  storeId: string;
  customerId: string;
  channel: string;
  state: ConversationState;
  aiPausedUntil: string | null;
  aiPausedReason: string | null;
  handoffReason: string | null;
  latestOrder: { status: OrderStatus; totalKobo: number } | null;
  lastMessageAt: string;
  customer: { id: string; name: string | null; phoneNumber: string | null; whatsappLid: string | null };
  lastMessage: MessageDto | null;
}

export interface ConversationCartItemDto {
  id: string;
  productId: string;
  productName: string;
  variantId: string | null;
  variantLabel: string | null;
  quantity: number;
  unitPriceKobo: number;
}

export interface ConversationDetailResponse {
  conversation: {
    id: string;
    storeId: string;
    customerId: string;
    channel: string;
    state: ConversationState;
    aiPausedUntil: string | null;
    aiPausedReason: string | null;
    handoffReason: string | null;
    lastMessageAt: string;
    customer: {
      id: string;
      name: string | null;
      phoneNumber: string | null;
      whatsappLid: string | null;
      optedOut: boolean;
      notes: string | null;
      tags: string[];
    };
    latestOrder: {
      id: string;
      orderNumber: string;
      status: OrderStatus;
      totalKobo: number;
      createdAt: string;
    } | null;
    cart: {
      id: string;
      status: string;
      reservedUntil: string | null;
      items: ConversationCartItemDto[];
    } | null;
  };
  messages: MessageDto[];
}

export interface CustomerSummary {
  id: string;
  storeId: string;
  name: string | null;
  phoneNumber: string | null;
  whatsappLid: string | null;
  notes: string | null;
  tags: string[];
  optedOut: boolean;
  createdAt: string;
}

export interface OrderSummary {
  id: string;
  orderNumber: string;
  trackingToken: string;
  storeId: string;
  customerId: string;
  status: OrderStatus;
  subtotalKobo: number;
  deliveryFeeKobo: number;
  totalKobo: number;
  requiresApproval: boolean;
  approvalReason: string | null;
  paidAt: string | null;
  createdAt: string;
  customer: { id: string; name: string | null; phoneNumber: string | null };
}

export interface SettlementRecordDto {
  id: string;
  storeId: string;
  totalOrdersCount: number;
  grossSalesKobo: number;
  platformFeeKobo: number;
  netSettledKobo: number;
  status: string;
  settledAt: string | null;
  createdAt: string;
}

export interface CreditLedgerEntryDto {
  id: string;
  storeId: string;
  deltaCredits: number;
  remainingCredits: number;
  reason: string;
  referenceId: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface VenddlyInvoiceDto {
  id: string;
  invoiceNumber: string;
  storeId: string;
  type: string;
  subtotalKobo: number;
  vatKobo: number;
  totalKobo: number;
  status: string;
  issuedAt: string;
}

export interface NotificationDto {
  id: string;
  storeId: string;
  type: string;
  title: string;
  body: string;
  dataJson: unknown;
  readAt: string | null;
  createdAt: string;
}

export interface BankDto {
  code: string;
  name: string;
}

export interface BillingPlansResponse {
  plans: Array<PlanConfig & { priceKobo: number | null }>;
  creditPackages: Array<{
    id: string;
    label: string;
    credits: number;
    priceKobo: number;
    subscriberPriceKobo: number;
    bonusCredits: number;
  }>;
  creditExpiryDays: number;
}

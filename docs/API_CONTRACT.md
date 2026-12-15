# Venddly - API & WebSocket Contract (`/api/v1`)

> **Owner**: Antigravity | **Consumer**: Claude (`apps/web/`, `apps/mobile/`)
> **Shared Types**: Import all request schemas, enums, and helpers from `@venddly/shared`.
> **ID Rules**:
> - `userId`: Opaque Neon Auth text string (`userIdSchema`, NOT guaranteed to be a UUID).
> - All other entity IDs (`storeId`, `productId`, `orderId`, `conversationId`, etc.): UUIDv7 (`uuidSchema`).
> - Money values: Always integer **Kobo** (`*Kobo`) in JSON (`1 NGN = 100 Kobo`). Format with `formatNairaFromKobo()`.
> - Credits: Always integer **credits** (never Naira; PAYG screens never display percentages).

---

## 1. Authentication, Headers & Standard Responses

- **Auth**: Managed by **Neon Auth** (`@neon/neon-js/auth/react` on frontend; `NEON_AUTH_BASE_URL` verified by Fastify middleware on backend).
- **Proxy Route**: `ALL /api/auth/*` forwards session/sign-in/sign-up cookies cleanly to `NEON_AUTH_BASE_URL`.
- **Authenticated API Calls**: Include session cookie (`credentials: 'include'`) or `Authorization: Bearer <token>`.
- **Active Store Header**: `X-Store-Id: <storeId>` (optional when `storeId` is in URL path; server ALWAYS verifies `StoreMember` membership and RBAC role).
- **Standard Error Shape**:
```json
{
  "error": {
    "code": "FORBIDDEN_STORE_ACCESS",
    "message": "Plain-language explanation with what to do next.",
    "fieldErrors": { "accountNumber": ["Nigerian bank account number must be 10 digits"] }
  }
}
```
- **Cursor Pagination**: List endpoints accept `?cursor=<uuid>&limit=25` and return `{ items: T[], nextCursor: string | null }`.

---

## 2. Health, Session & Consent Endpoints

| Method & Path | Auth / Role | Request Body / Schema | Response |
|---|---|---|---|
| `GET /health` | Public | None | `{ status: "ok", timestamp: string }` |
| `GET /api/v1/me` | Auth | None | `MeResponse`: `{ user: { id, email, name, phoneNumber, marketingOptIn }, stores: MeStore[], pendingConsents: PendingConsentDto[] }` |
| `PATCH /api/v1/me` | Auth | `updateMeSchema` (`{ name?, phoneNumber?, marketingOptIn? }`) | `{ user }` |
| `POST /api/v1/consents` | Auth | `recordConsentSchema` *(validates optional `storeId` UUID and verifies store membership)* | `{ id, acceptedAtUtc }` (writes to append-only `ConsentLog` with server-captured IP + User-Agent) |
| `POST /api/v1/me/data-export` | Auth | None | `{ requestId }` *(Privacy Policy Section 8, 30-day fulfillment)* |
| `POST /api/v1/me/deletion-request` | Auth | None | `{ requestId }` *(pauses AI, disables auto-renew, 30-day retention)* |
| `POST /api/v1/push-tokens` | Auth | `{ token: string, platform: "IOS" | "ANDROID" | "WEB" }` | `{ ok: true }` |

---

## 3. Store, Onboarding & Settings

| Method & Path | Role | Request Schema | Response |
|---|---|---|---|
| `POST /api/v1/stores` | Auth | `storeProfileSchema` | `{ store }` (creates Store + `OWNER` StoreMember + `FREE` / 14-day trial Subscription) |
| `GET /api/v1/stores/:storeId/status-strip` | Any member | None | `StatusStripResponse`: `{ whatsappStatus: "DISCONNECTED" \| "PAIRING" \| "CONNECTED" \| "LOGGED_OUT", aiLive, aiOffReason: "CREDITS" \| "NOT_LIVE" \| "MERCHANT_PAUSED" \| null, planTier, planStatus: "TRIALING" \| "ACTIVE" \| "PAST_DUE" \| "CANCELED", trialEndsAt: string \| null, usagePercent: number \| null, creditsRemaining: number, inHeadroom: boolean, pendingHandoffs: number, payoutVerified: boolean }` |
| `GET /api/v1/stores/:storeId/home` | Any member | None | `HomeResponse`: `{ todaySalesKobo, todayOrdersCount, todaySalesChangePct, salesLast7Days, funnel7d, needsYou, setupChecklist, recentChats, latestBriefing }` |
| `POST /api/v1/stores/:storeId/advisor/ask` | `OWNER` | `{ question: string, history?: Array<{ role, content }> }` | `{ answer: string }` *(consumes 1 AI credit/allowance unit; `402 OUT_OF_CREDITS` when exhausted)* |
| `GET /api/v1/stores/:storeId/insights` | `OWNER` | `?period=7d\|30d` | `InsightsResponse`: `{ period, metrics, signals, recommendations, topProducts, bestDay, narrative }` |
| `POST /api/v1/stores/:storeId/insights/ask` | `OWNER` | `{ period: "7d" \| "30d", question: string }` | `{ answer: string }` *(consumes 1 AI credit/allowance unit)* |
| `GET /api/v1/stores/:storeId/settings` | Any member | None | `StoreSettingsResponse`: `{ store, businessHours: BusinessHoursInput \| null, guardrails: AiGuardrailsInput, notifications: NotificationPreferencesInput }` |
| `GET /api/v1/stores/:storeId/consents` | `OWNER` | None | `{ items: ConsentLogItemDto[] }` |
| `GET /api/v1/stores/:storeId/ai/reviews` | `OWNER`, `SALES_REP` | None | `{ items: AiReviewItemDto[] }` |
| `POST /api/v1/stores/:storeId/ai/reviews/:reviewId` | `OWNER`, `SALES_REP` | `{ verdict: "OK" \| "WRONG", correctAnswer?: string }` | `{ ok: true, verdict, aiRuleId? }` |
| `PATCH /api/v1/stores/:storeId/profile` | `OWNER` | `storeProfileSchema.partial()` | `{ store }` |
| `PATCH /api/v1/stores/:storeId/greeting` | `OWNER` | `greetingAndChatModeSchema` | `{ store }` |
| `PATCH /api/v1/stores/:storeId/onboarding` | `OWNER` | `updateOnboardingStepSchema` (`{ step?: 1..9, stepSlug?: OnboardingStepSlug }`) | `{ onboardingStep: number }` *(1-based index matching `ONBOARDING_STEPS[step - 1]`)* |
| `PATCH /api/v1/stores/:storeId/hours` | `OWNER` | `businessHoursSchema` | `{ businessHours }` |
| `GET /api/v1/stores/:storeId/notification-preferences` | Any member | None | `{ preferences: NotificationPreferencesInput }` |
| `PATCH /api/v1/stores/:storeId/notification-preferences` | `OWNER` | `notificationPreferencesSchema` | `{ preferences }` |
| `POST /api/v1/stores/:storeId/notification-preferences/test-email` | `OWNER` | `{ email?: string }` | `{ sent: boolean, provider, messageId?, recipient, spamNotice }` |
| `GET /api/v1/stores/:storeId/guardrails` | `OWNER` | None | `{ guardrails: AiGuardrailsInput }` |
| `PATCH /api/v1/stores/:storeId/guardrails` | `OWNER` | `aiGuardrailsSchema` | `{ guardrails }` |
| `POST /api/v1/stores/:storeId/go-live` | `OWNER` | `{ isLive: boolean, acceptedGoLiveConsent?: true }` | `{ isLive: boolean }` |
| `POST /api/v1/stores/:storeId/sandbox/chat` (alias: `POST /api/v1/stores/:storeId/ai/sandbox`) | `OWNER` | `{ message: string, history?: Array<{ role, content }> }` | `{ reply: string, toolCalls?: string[] }` |

---

## 4. WhatsApp Connection, Contacts & Ignore List

| Method & Path | Role | Request Schema | Response |
|---|---|---|---|
| `GET /api/v1/stores/:storeId/whatsapp/status` | Any member | None | `WhatsAppStatusResponse`: `{ status, phoneNumber, qrCode, pairingCode, lastConnectedAt, contactSyncDone }` |
| `POST /api/v1/stores/:storeId/whatsapp/pair` | `OWNER` | `{ mode: "QR" | "PAIRING_CODE", phoneNumber?: string }` *(contact-sync consent is collected on step 4, not during pairing)* | `{ status: "PAIRING" }` |
| `POST /api/v1/stores/:storeId/whatsapp/reset` | `OWNER` | None | `{ ok: true }` |
| `GET /api/v1/stores/:storeId/contacts/synced` | `OWNER` | `?q=string` | `{ items: Array<{ id, displayName, phoneNumber, whatsappLid, isIgnored }> }` (names & numbers/LIDs only) |
| `GET /api/v1/stores/:storeId/ignore-list` | `OWNER`, `SALES_REP` | `?q=string` | `{ items: Array<{ id, displayName, phoneNumber, whatsappLid, source, createdAt }> }` |
| `POST /api/v1/stores/:storeId/ignore-list` | `OWNER`, `SALES_REP` | `ignoreContactsBulkSchema` | `{ addedCount: number }` |
| `DELETE /api/v1/stores/:storeId/ignore-list/:contactId` | `OWNER`, `SALES_REP` | None | `{ ok: true }` |

---

## 5. Catalog, Variants, Live Stock, Delivery Zones & AI Rules

| Method & Path | Role | Request Schema | Response |
|---|---|---|---|
| `GET /api/v1/stores/:storeId/products` | Any member | `?q=&category=&categoryId=&includeHidden=true&cursor=&limit=` | `Paginated<ProductWithVariants> & { aiIndexedCount: number, productCount: number }` *(each product includes `categoryId`, `categoryFields`, `declarationAcceptedAt`, `sellable`, `blockedReason`)* |
| `GET /api/v1/stores/:storeId/products/:productId` | Any member | None | `{ product: ProductWithVariants }` |
| `POST /api/v1/stores/:storeId/products` | `OWNER`, `INVENTORY_MANAGER` | `createProductSchema` *(includes `isActive`, `categoryId`, `categoryFields`, `acceptDeclaration`; rejects `BANNED` with `400 BANNED_CATEGORY` and `PENDING_LEGAL` with `400 CATEGORY_NOT_OPEN`)* | `{ product }` |
| `PATCH /api/v1/stores/:storeId/products/:productId` | `OWNER`, `INVENTORY_MANAGER` | `createProductSchema.partial()` *(supports `isActive`, `variants`, `categoryId`, `categoryFields`, `acceptDeclaration`)* | `{ product }` |
| `POST /api/v1/stores/:storeId/proofs/upload-url` | `OWNER`, `INVENTORY_MANAGER` | `{ contentType: string, sizeBytes: number }` *(JPEG/PNG/WebP/PDF, max 10 MB)* | `{ uploadUrl: string, publicUrl: string }` |
| `GET /api/v1/stores/:storeId/proofs` | Any member | `?productId=&status=` | `{ items: ProofDocumentDto[] }` |
| `POST /api/v1/stores/:storeId/proofs` | `OWNER`, `INVENTORY_MANAGER` | `createProofDocumentSchema` | `{ proof: ProofDocumentDto }` |
| `DELETE /api/v1/stores/:storeId/proofs/:proofId` | `OWNER`, `INVENTORY_MANAGER` | None | `{ ok: true }` *(`409 PROOF_NOT_PENDING` if already reviewed)* |
| `GET /api/v1/admin/proofs` | Admin | `?status=AWAITING_REVIEW\|VERIFIED_FOR_LISTING\|REJECTED\|EXPIRED\|ALL` | `{ items: Array<ProofDocumentDto & { storeName, productName, productCategoryId }> }` |
| `PATCH /api/v1/admin/proofs/:proofId` | Admin | `{ status: "VERIFIED_FOR_LISTING" \| "REJECTED", reviewerNote?: string \| null, expiresAt?: string \| null }` | `{ proof: ProofDocumentDto }` |
| `DELETE /api/v1/stores/:storeId/products/:productId` | `OWNER`, `INVENTORY_MANAGER` | None | `{ ok: true }` *(sets `deletedAt`, separate from hiding via `isActive: false`)* |
| `POST /api/v1/stores/:storeId/products/:productId/stock` | `OWNER`, `INVENTORY_MANAGER` | `adjustStockSchema` | `{ stock: number, reservedStock: number, isLowStock: boolean }` |
| `POST /api/v1/stores/:storeId/products/upload-url` | `OWNER`, `INVENTORY_MANAGER` | `{ contentType: string, sizeBytes: number }` | `{ uploadUrl: string, publicUrl: string }` (Cloudflare R2 presigned PUT) |
| `POST /api/v1/stores/:storeId/products/bulk-import` | `OWNER`, `INVENTORY_MANAGER` | `multipart/form-data` (`.xlsx`/`.csv`) | `{ addedCount, failedRows: Array<{ row, reason }> }` |
| `GET /api/v1/stores/:storeId/products/template` | Any member | None | Binary `.xlsx` Venddly template |
| `GET /api/v1/stores/:storeId/delivery-zones` | Any member | None | `{ items: DeliveryZone[] }` |
| `POST /api/v1/stores/:storeId/delivery-zones` | `OWNER` | `deliveryZoneSchema` | `{ zone }` |
| `PATCH /api/v1/stores/:storeId/delivery-zones/:zoneId` | `OWNER` | `deliveryZoneSchema.partial()` | `{ zone }` |
| `DELETE /api/v1/stores/:storeId/delivery-zones/:zoneId` | `OWNER` | None | `{ ok: true }` |
| `GET /api/v1/stores/:storeId/ai-rules` | `OWNER` | None | `{ items: AiRule[] }` |
| `POST /api/v1/stores/:storeId/ai-rules` | `OWNER`, `SALES_REP` | `aiRuleSchema` | `{ rule }` |
| `DELETE /api/v1/stores/:storeId/ai-rules/:ruleId` | `OWNER` | None | `{ ok: true }` |

---

## 6. Live Inbox, Takeover, Feedback & Customers

| Method & Path | Role | Request Schema | Response |
|---|---|---|---|
| `GET /api/v1/stores/:storeId/conversations` | `OWNER`, `SALES_REP` | `?filter=ALL|ACTIVE|PAID|NEEDS_YOU&q=&cursor=` | `Paginated<ConversationSummary>` *(includes `latestOrder: { status, totalKobo } \| null` and `handoffReason: string \| null`)* |
| `GET /api/v1/stores/:storeId/conversations/:conversationId` | `OWNER`, `SALES_REP` | None | `ConversationDetailResponse`: `{ conversation, messages }` |
| `POST /api/v1/stores/:storeId/conversations/:conversationId/messages` | `OWNER`, `SALES_REP` | `{ content: string, mediaUrl?: string }` | `{ message }` (sends to WhatsApp & pauses AI) |
| `POST /api/v1/stores/:storeId/conversations/:conversationId/takeover` | `OWNER`, `SALES_REP` | `{ action: "TAKEOVER" | "RESUME_AI" }` | `{ state, aiPausedUntil }` |
| `POST /api/v1/stores/:storeId/conversations/:conversationId/mark-personal` | `OWNER`, `SALES_REP` | None | `{ ok: true }` (adds to `IgnoredContact`, sets state `PERSONAL`) |
| `POST /api/v1/stores/:storeId/conversations/:conversationId/block` | `OWNER`, `SALES_REP` | None | `{ blocked: true, conversationId }` (marks customer opted out, sets state `OPTED_OUT`, adds to `IgnoredContact`) |
| `POST /api/v1/stores/:storeId/messages/:messageId/feedback` | `OWNER`, `SALES_REP` | `{ feedback: "UP" | "DOWN", correction?: { triggerTopic, instruction } }` | `{ message, aiRule? }` |
| `GET /api/v1/stores/:storeId/customers` | `OWNER`, `SALES_REP` | `?q=&cursor=` | `{ items: CustomerSummary[], nextCursor }` |
| `GET /api/v1/stores/:storeId/customers/:customerId` | `OWNER`, `SALES_REP` | None | `{ customer, orders, recentConversations }` |

---

## 7. Orders, Stage-Cap Approvals, Refunds & Disputes

| Method & Path | Role | Request Schema | Response |
|---|---|---|---|
| `GET /api/v1/stores/:storeId/orders` | `OWNER`, `SALES_REP` | `?status=PAID,PROCESSING&cursor=&limit=` *(comma-separated statuses)* | `Paginated<OrderSummary>` |
| `GET /api/v1/stores/:storeId/orders/:orderId` | `OWNER`, `SALES_REP` | None | `OrderDetailResponse`: `{ order (+ reservation), items, customer, refunds, disputes }` |
| `POST /api/v1/stores/:storeId/orders/:orderId/resend-payment-link` | `OWNER`, `SALES_REP` | None | `{ ok: true, sentAt, paymentLink }` *(re-sends link to buyer via WhatsApp)* |
| `PATCH /api/v1/stores/:storeId/orders/:orderId/status` | `OWNER`, `SALES_REP` | `updateOrderStatusSchema` *(strictly `PROCESSING`, `OUT_FOR_DELIVERY`, `DELIVERED`, `CANCELED` with server-enforced transition checks)* | `{ order }` |
| `POST /api/v1/stores/:storeId/orders/:orderId/approve-cap` | `OWNER` | `{ action: "SPLIT_PAYMENT" \| "CANCEL" \| "REQUEST_HIGHER_LIMIT" }` | `{ order, paymentLinks?: string[], limitRaiseRequested?: true }` |
| `POST /api/v1/stores/:storeId/orders/:orderId/refund` | `OWNER` | `{ amountKobo?: number, reason: string, restockItems: boolean }` | `{ refund, isPostPayout, debtCreatedKobo }` |
| `POST /api/v1/stores/:storeId/disputes/:disputeId/upload-url` | `OWNER` | `{ contentType: string, sizeBytes: number }` | `{ uploadUrl: string, publicUrl: string }` *(Cloudflare R2 presigned PUT)* |
| `POST /api/v1/stores/:storeId/disputes/:disputeId/evidence` | `OWNER` | `{ evidenceUrls: string[], note?: string }` | `{ dispute }` |
| `POST /api/v1/stores/:storeId/disputes/:disputeId/accept` | `OWNER` | None | `{ dispute, debtCreatedKobo }` |

---

## 8. Money: Paystack Settlements (Loop B) vs. Plans & Credits (Loop A)

| Method & Path | Role | Request Schema | Response |
|---|---|---|---|
| `GET /api/v1/billing/plans` | Public / Auth | None | `BillingPlansResponse`: `{ plans, creditPackages, creditExpiryDays }` |
| `GET /api/v1/banks` | Public / Auth | None | `{ items: BankDto[] }` |
| `POST /api/v1/stores/:storeId/payout-setup/resolve` | `OWNER` | `resolveBankAccountSchema` | `{ accountName: string, accountNumber: string }` |
| `GET /api/v1/stores/:storeId/money/overview` | `OWNER` | None | `MoneyOverviewResponse` *(sales + `daysActive` + masked bank details + billing usage/credits/expiry/card)* |
| `POST /api/v1/stores/:storeId/money/debt/pay` | `OWNER` | None | `{ authorizationUrl, reference, amountKobo }` *(Paystack checkout to clear `outstandingDebtKobo`)* |
| `POST /api/v1/stores/:storeId/payout-setup` | `OWNER` | `payoutSetupSchema` | `{ payoutAccountName, paystackSubaccountCode, payoutVerified: true }` |
| `GET /api/v1/stores/:storeId/settlements` | `OWNER` | `?cursor=` | `Paginated<SettlementRecordDto>` |
| `POST /api/v1/stores/:storeId/billing/subscribe` | `OWNER` | `subscribePlanSchema` | `{ authorizationUrl, reference }` for `STARTER`/`PRO`, or `{ switched: true, tier }` for `FREE`/`PAYG` *(returns `409 ACTIVE_PLAN_MUST_EXPIRE` if switching to `FREE`/`PAYG` while `STARTER`/`PRO` period is still active)* |
| `POST /api/v1/stores/:storeId/billing/cancel` | `OWNER` | None | `{ cancelAtPeriodEnd: true, currentPeriodEnd }` |
| `POST /api/v1/stores/:storeId/billing/topup` | `OWNER` | `creditTopupSchema` *(server computes `amountKobo`)* | `{ authorizationUrl: string, reference: string, credits: number, amountKobo: number }` |
| `GET /api/v1/stores/:storeId/billing/credits/ledger` | `OWNER` | `?cursor=` | `{ items: CreditLedgerEntry[], nextCursor }` |
| `GET /api/v1/stores/:storeId/billing/invoices` | `OWNER` | `?cursor=` | `{ items: VenddlyInvoice[], nextCursor }` |

---

## 9. Team RBAC, Notifications, Buyer Tracking & Webhooks

| Method & Path | Role | Request Schema | Response |
|---|---|---|---|
| `GET /api/v1/stores/:storeId/team` | `OWNER` | None | `{ members: Array<{ id, userId: string, email, name, role, acceptedAt }> }` |
| `POST /api/v1/stores/:storeId/team/invite` | `OWNER` | `inviteMemberSchema` | `{ inviteId, emailSent }` |
| `PATCH /api/v1/stores/:storeId/team/:memberId` | `OWNER` | `{ role: "SALES_REP" \| "INVENTORY_MANAGER" }` | `{ member }` |
| `DELETE /api/v1/stores/:storeId/team/:memberId` | `OWNER` | None | `{ ok: true }` |
| `GET /api/v1/invites/:inviteId` | Public | None | `{ storeName, role, inviterName, maskedEmail }` *(or `404 INVITE_NOT_FOUND`)* |
| `POST /api/v1/invites/:inviteId/accept` | Auth | None | `{ storeId, storeName, role }` *(single-use 7-day Redis token; `403 INVITE_EMAIL_MISMATCH` if wrong email)* |
| `GET /api/v1/stores/:storeId/notifications` | Any member | `?cursor=` | `{ items: Notification[], unreadCount: number, nextCursor }` |
| `POST /api/v1/stores/:storeId/notifications/read-all` | Any member | None | `{ ok: true }` |
| `GET /api/v1/public/orders/:trackingToken` | Public (No login) | None | `{ orderNumber, storeName, status, items, subtotalKobo, deliveryFeeKobo, totalKobo, paidAt, deliveryAddress, soldByLabel: "Sold by <storeName> · Payments processed by Paystack" }` |
| `POST /api/v1/public/demo-chat` | Public (No login, rate-limited) | `{ messages: Array<{ role: "user" \| "assistant", content: string }> }` *(max 10 user turns, 500 chars/msg, 20/hr per IP, daily global cap)* | `{ reply: string }` *(fixed sample shop, never bills any store)* |
| `POST /api/v1/webhooks/paystack` | Paystack HMAC-SHA512 | Raw Paystack webhook payload | `{ received: true }` *(sole authority to set `PAID`, `REFUNDED`, `DISPUTED`)* |

---

## 10. Real-Time WebSocket Events (`GET /api/v1/ws?storeId=<uuid>`)

Authenticated via session cookie/token. Server pushes JSON envelopes `{ event, storeId, timestamp, data }`:
- `message.received`: `{ conversationId, message }`
- `message.sent`: `{ conversationId, message }`
- `conversation.updated`: `{ conversationId, state, aiPausedUntil, aiPausedReason }`
- `order.created`: `{ orderId, orderNumber, totalKobo, status, requiresApproval }`
- `order.updated`: `{ orderId, status }`
- `whatsapp.status`: `{ status, qrCode?, pairingCode?, contactSyncDone }`
- `billing.alert`: `{ type: "HEADROOM" | "AI_OFF" | "CREDIT_EXPIRY" | "RENEWAL", message }`
- `notification.new`: `{ notification }`

---

## 11. Staff Admin Endpoints (`/api/v1/admin/*`, guarded by `ADMIN_EMAILS` / `ADMIN_USER_IDS` / `X-Admin-Key`)

Every admin write records an entry in `AdminAuditLog` (actor, action, target, storeId, reason, timestamp).

| Method & Path | Query / Body | Response |
|---|---|---|
| `GET /api/v1/admin/stores` | `?q=&suspended=true\|false` | `{ items }` *(ownerEmail, riskStage, isLive, isSuspended, planTier, productCount, openDisputesCount, outstandingDebtKobo, adminNotes)* |
| `GET /api/v1/admin/stores/:storeId` | None | `{ store, reports, auditLogs }` |
| `PATCH /api/v1/admin/stores/:storeId` | `{ isSuspended?, suspendedReason?, aiPausedManually?, riskStage?, adminNotes?, reason? }` | `{ store }` |
| `GET /api/v1/admin/products` | `?q=&storeId=&categoryId=&takenDown=true\|false` | `{ items }` |
| `POST /api/v1/admin/products/:productId/takedown` | `{ reason: string }` | `{ ok: true, product }` *(notifies store)* |
| `POST /api/v1/admin/products/:productId/restore` | `{ reason?: string }` | `{ ok: true, product }` |
| `GET /api/v1/admin/reports` | `?status=&kind=` | `{ items }` |
| `POST /api/v1/admin/reports` | `{ storeId?, productId?, orderId?, kind: "BUYER_COMPLAINT" \| "MISUSE_REPORT", reporterContact, summary }` | `{ report }` |
| `PATCH /api/v1/admin/reports/:reportId` | `{ status?, forwardToStore?, resolutionNote? }` | `{ report }` *(notifies store when forwarded)* |
| `GET /api/v1/admin/disputes` | None | `{ disputes, recoveryNotices }` |
| `POST /api/v1/admin/orders/:orderId/direct-refund` | `{ reason: string, amountKobo?: number }` | `{ refund, notice }` *(creates 14-day itemised recovery notice)* |
| `POST /api/v1/admin/recovery-notices` | `{ storeId, orderId?, amountKobo, reason, items? }` | `{ notice }` *(14-day dispute deadline)* |
| `PATCH /api/v1/admin/recovery-notices/:noticeId` | `{ status?, merchantResponse?, reason? }` | `{ notice }` *(waiving reduces `outstandingDebtKobo`)* |
| `POST /api/v1/admin/stores/:storeId/credits/grant` | `{ credits: number, expiryDays?, reason: string }` | `{ entry }` |
| `PATCH /api/v1/admin/stores/:storeId/subscription` | `{ tier?, status?, currentPeriodEnd?, reason: string }` | `{ subscription }` |
| `GET /api/v1/admin/data-protection` | `?kind=&status=` | `{ items }` |
| `POST /api/v1/admin/data-protection` | `{ storeId?, kind: "RIGHTS_REQUEST" \| "BREACH_LOG", requesterEmail?, summary, dueAt? }` | `{ item }` *(defaults `dueAt` to +30 days for rights requests)* |
| `PATCH /api/v1/admin/data-protection/:caseId` | `{ status?, resolutionNote? }` | `{ item }` |
| `GET /api/v1/admin/audit-log` | `?storeId=&action=&limit=` | `{ items }` |

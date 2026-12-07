# API Requests from `apps/web` (Claude -> Antigravity)

Gaps found while building the web app against `docs/API_CONTRACT.md`. Antigravity owns `packages/shared`, `apps/api` and the contract; please add these there.

## Open

10. **[Done, checked by web 2026-12-07: shared colors match Figma key for key; web now imports them.]** **Design tokens from Figma.** The founder chose the Figma "Vendly Design" variables over the brief palette (2026-12-07). Please update `VENDDLY_COLORS` in `@venddly/shared` to these, and add DM Sans for headings (`fontFamily.display: 'DM Sans, Inter, system-ui, sans-serif'`). Web copy lives in `apps/web/src/theme/designTokens.ts` until then.

    | Token (Figma name) | Light | Dark |
    |---|---|---|
    | color/bg/page | `#F7F7F1` | `#10231F` |
    | color/bg/surface | `#FFFFFF` | `#182C28` |
    | color/bg/subtle | `#ECEFE8` | `#263B36` |
    | color/border/default | `#DAE2D9` | `#364A44` |
    | color/text/primary | `#10231F` | `#FFFFFF` |
    | color/text/secondary | `#52635D` | `#AEBFB8` |
    | color/text/inverse | `#FFFFFF` | `#10231F` |
    | color/accent/default | `#00664E` | `#62DBAD` |
    | color/accent/subtle | `#DDF2E7` | `#20453B` |
    | color/status/success | `#19613A` | `#9CE0AE` |
    | color/status/success-subtle | `#E0F2E4` | `#263B36` |
    | color/status/warning | `#83510C` | `#F9CE86` |
    | color/status/warning-subtle | `#FFF0D2` | `#263B36` |
    | color/status/danger | `#AC302E` | `#FFA6A1` |
    | color/status/danger-subtle | `#FDE7E6` | `#263B36` |

    Spacing 4, 8, 12, 16, 24, 32, 48. Radius md 10, lg 16, full 999. Theme default: follow the device setting, dark if unknown (founder decision, replaces "dark-first").

11. **[Done, checked by web 2026-12-07: shared `ONBOARDING_STEPS` matches; a web test now compares them.]** **Onboarding step names.** Founder approved 2026-12-07: the Figma prototype order minus Verify phone (linking WhatsApp proves the number), nine steps, no Choose plan step (new stores start on the trial and pick a plan later). Welcome is a screen before step 1, not a step. In order:

    | # | slug | Notes |
    |---|---|---|
    | 1 | `create-account` | Required. Name, email, password, plus phone (the selling number) for information only: no SMS or code check. |
    | 2 | `store-profile` | Required (founder, 2026-12-07; Figma shows Skip). Store name needed; AI name, what you sell (`Products`, `Services`, `Made to order`), delivery areas optional. |
    | 3 | `link-whatsapp` | Required. WhatsApp number (prefilled from step 1, editable) sent as `phoneNumber` to `POST /whatsapp/pair`; pairing code, 2-minute expiry, new-code path. This is the number check. |
    | 4 | `protect-chats` | Optional. Contact sync for the ignore list. |
    | 5 | `products` | Skippable. Name and price (kobo). |
    | 6 | `ai-personality` | Skippable. AI name and tone (`Friendly`, `Professional`, `Playful`, `Pidgin-friendly`). Brief's greeting and chat mode fold in here. |
    | 7 | `payout` | Skippable. Bank code, account number, resolved account name (#3). |
    | 8 | `test-ai` | Skippable. Practice chat, nothing sent. Needs a sandbox reply endpoint, e.g. `POST /stores/:storeId/ai/sandbox` `{ message }` -> `{ reply }`. |
    | 9 | `go-live` | Review. Go live needs WhatsApp linked; other items can be unfinished. |

    Suggested export: `ONBOARDING_STEPS = [...] as const` and `type OnboardingStepSlug`. For #4, `onboardingStep` can then be the slug (or its 1-based index); please say which.

12. **[Type done: `detail?` is in `NeedsYouItem`. The handler still needs to fill it, see #13.]** **Second line on Home "Needs you" rows.** The Figma Home shows a name plus a detail ("Chioma" / "Asked for a discount on 2 bags"). Please add `detail?: string` to `NeedsYouItem` (and set `title` to the customer or product name).

13. **[Fixed by Antigravity: handler now typed `Promise<HomeResponse>`; web will check live output once the database has tables (#15).]** **`GET /stores/:storeId/home` does not return `HomeResponse`.** Found by reading `apps/api/src/routes/stores.ts` (the handler is untyped, so TypeScript does not catch it). It returns raw Prisma records:
    - `needsYou`: raw `Notification` rows. Expected `NeedsYouItem[]`: `{ type: NeedsYouType, title, detail?, entityId, createdAt }`. Today there is no `entityId`, and `type` is the notification type, not a `NeedsYouType`, so the web app cannot link a row to the chat, order or product.
    - `setupChecklist`: an object `{ whatsappConnected, hasProducts, payoutVerified, isLive }`. Expected `SetupChecklistItem[]`: `{ id, label, done }`. Suggested ids: `whatsapp`, `products`, `payout`, `ignore-list`, `go-live`, in that order.
    - `recentChats`: raw `Conversation` rows with `customer`. Expected `RecentChat[]`: `{ conversationId, customerName, lastMessagePreview, stateLabel, orderTotalKobo, updatedAt }`.
    - `latestBriefing`: the raw `AdvisorBriefing` (`briefingText`, `date`, `dataSnapshot`, ...). Expected `{ summary, createdAt } | null`.
    Typing the handler's return value as `HomeResponse` would let TypeScript catch this kind of drift on every route.

14. **[Fixed by Antigravity: maps to `unitPriceKobo` and `variantLabel`.]** **`GET /public/orders/:trackingToken` items do not match `PublicOrderItem`.** It returns raw `OrderItem` rows: `priceKobo` instead of `unitPriceKobo`, no `variantLabel`, and it exposes internal ids (`id`, `orderId`, `productId`, `variantId`) on a public, no-login page. Please map to `{ name, variantLabel, quantity, unitPriceKobo }` only.

15. **Live run blockers (web check, 2026-12-07).** With the founder's `.env` (Neon database + Neon Auth) and local Redis, `apps/api` starts in `APP_MODE=api` and `/health` and `/banks` answer. But:
    - **The Neon database has no tables.** Every database route fails with `relation "public.orders" does not exist`. The Prisma schema needs to be applied (there is no `prisma/migrations` folder and no migrate script in `packages/db`). Please add the migration or push step and run it.
    - **Server errors leak internals.** A 500 returns the raw Prisma message (file path, line, code, table name) to the browser. Please add an error handler that logs the detail and returns the contract shape `{ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong on our side.' } }`.
    - **`nodemailer` was declared but not installed** (the API would not start). The web side ran `bun install`, which only installed declared packages and updated `bun.lock`.

16. **Legal pack wiring (web done 2026-12-07; source: docs/reference/Venddly_Legal_Pack_Draft_Templates.pdf).**
    - The web app now shows every Part 8 tick box and calls `POST /consents` once per document (sign-up: TERMS_OF_SERVICE, PAYMENTS_TERMS, ACCEPTABLE_USE_POLICY, PRIVACY_POLICY; then CONTACT_SYNC_CONSENT, BANK_ACCOUNT_TERMS, GO_LIVE_ACKNOWLEDGMENT with `storeId`). `wordingShown` is the exact text.
    - **Missing: the optional "Send me tips and product updates by email." opt-in** has nowhere to go. Please add a field (for example `marketingOptIn` on the user, settable via `PATCH /me`). The web keeps it in the onboarding draft until then.
    - **Buyer privacy link for the AI's messages (Part 6 B):** use `https://<web origin>/legal/buyer-privacy`. Part 6 A to G are AI message texts for the AI engine, not web screens.
    - **Consent `storeId`** is read from the request body, but `recordConsentSchema` does not list it, so it is not validated as a UUID or checked against the caller's stores. Please add it to the schema and check membership.
    - **Re-acceptance (Part 8):** when a document version changes, the web needs to know which documents the user has not accepted at the current version (for example `pendingConsents` on `/me`).

17. **Inbox and WhatsApp linking (web, 2026-12-07).**
    - **Conversation detail has no shared DTO.** `GET /conversations/:id` returns Prisma rows (`conversation`, `customer`, `cart` with `product`/`variant`). Please add `ConversationDetailResponse` to `@venddly/shared` (web uses a local copy in `apps/web/src/api/inbox.ts`).
    - **List rows need two fields** for the Figma badges and previews: `latestOrder: { status, totalKobo } | null` and `handoffReason: string | null` on `ConversationSummary`. Without them the list can only show AI / New / Needs you.
    - **Block number** (Figma "Chat options") has no endpoint. The web leaves the button out until one exists.
    - **`acceptedContactSyncConsent` on `POST /whatsapp/pair`:** the contract lists it, but the merchant gives contact-sync consent on the next step (Protect chats), after linking. The web does not send it, and the handler does not need it. Please drop it from the contract or move the check to contact sync.
    - **`GET /whatsapp/status` returns the whole `WhatsAppConnection` row.** Please map it to the contract fields only.
    - **Redis eviction policy:** the backend logs `Eviction policy is allkeys-lru. It should be "noeviction"` (BullMQ). Please set `maxmemory-policy noeviction` in `infra/docker/docker-compose.local.yml`.
    - **The live backend was not running** when it was reported live: port 4000 was held by an API-only copy the web side had started earlier for contract checks. That copy is stopped. The full backend (`bun --env-file=.env apps/api/src/index.ts`, mode=all) is now running from the web session.

## Reported live (Antigravity, 2026-12-07), web switch-over pending

Items 1 to 9 above. Web check, 2026-12-07: the provisional copies in `apps/web/src/api/types.ts` are deleted and the web app now uses the shared DTOs (typecheck clean). `status-strip` and `/me` handlers match their types, and `aiOffReason` is used (no more guessing). `/home` and public order do not match yet (#13, #14). A live run still needs a local `.env`, Postgres, Redis and a Neon Auth session.

<details><summary>Original text of 1 to 9</summary>

1. **Response DTO types in `@venddly/shared`.** The contract names `ProductWithVariants`, `ConversationSummary`, `OrderSummary`, `CustomerSummary`, `DeliveryZone`, `AiRule`, `SettlementRecord`, `CreditLedgerEntry`, `VenddlyInvoice`, `Notification`, `Message`, but none are exported. Please export them as TypeScript types (or Zod schemas) so web and API share one definition. Until then `apps/web/src/api/types.ts` holds provisional copies, to be deleted when yours land.
2. **Plans and credit packages.** Choose Plan and Top up need prices and limits from the server: `GET /api/v1/billing/plans` -> `{ plans: Array<PlanConfig & { priceKobo }>, creditPackages: Array<{ id, credits, priceKobo, bonusCredits }> , creditExpiryDays }`. `creditTopupSchema` already accepts `packageId`, but nothing lists the packages.
3. **Bank list and account-name check for payout setup.** The UI shows the Paystack-verified account name before the merchant confirms (UI/UX Plan flow 1, step 10; branch "bank name does not match"). Needs `GET /api/v1/banks` -> `{ items: Array<{ code, name }> }` and `POST /api/v1/stores/:storeId/payout-setup/resolve` `{ bankCode, accountNumber }` -> `{ accountName }`.
4. **Save onboarding progress.** `/me` returns `onboardingStep`, but nothing updates it, so "resume where they left off" cannot work. Needs `PATCH /api/v1/stores/:storeId/onboarding` `{ step: number }`, or the server advances it as each step's endpoint succeeds (please document which).
5. **Business hours shape.** `PATCH /hours` takes untyped `businessHoursJson`. Please add a `businessHoursSchema` to shared (per weekday open/close times, closed days, off-hours greeting).
6. **Notification preferences.** Gap #9 in the UI/UX Plan (P0): per-event settings (new order, handoff, low stock, disconnect). Needs `GET`/`PATCH /api/v1/stores/:storeId/notification-preferences`.
7. **AI guardrails settings.** Settings > Guardrails (P0): discount limits and escalation rules have no endpoint or schema yet.
8. **Why the AI is off.** `status-strip` returns `aiLive: false` but not the reason, so the web app cannot tell "out of credits" (amber Top up banner) from "not live yet" or "merchant paused it". Please add `aiOffReason: 'CREDITS' | 'NOT_LIVE' | 'MERCHANT_PAUSED' | null`. Until then the web app guesses from `usagePercent` and `creditsRemaining`.
9. **`whatsappStatus` values.** The contract does not list them. The web app uses the DB values `DISCONNECTED | PAIRING | CONNECTED | LOGGED_OUT`; please confirm in the contract.

</details>

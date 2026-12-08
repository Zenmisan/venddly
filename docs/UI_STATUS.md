# Venddly web UI status

What is built in `apps/web` and what is left. Source lists: `docs/reference/Venddly_UI_UX_Plan_Screens_Flows_and_Gaps.pdf` ("All screens, by area") and the Figma file "Vendly Design" (pages Screens (Phone) 1:5, Screens (Desktop) 1:6, Buyer and WhatsApp 1:7).

Updated: 2026-12-08. Every screen ships with a phone and a desktop layout.

**Status key**

| Status | Meaning |
|---|---|
| Built | Built and checked at 390 px and 1440 px. |
| Built, no design | Built from the design system because Figma has no frame for it. |
| To build | Figma has a frame for it, but it is not built yet. |
| No design | No Figma frame yet. It will be built from the design system unless you say otherwise. |
| Later | P1/P2 in the UI/UX plan, or blocked by an open decision. |

## Summary

Counted by table row. Some rows group several small screens.

| Status | Rows |
|---|---|
| Built | 74 |
| Built, no design | 7 |
| To build (Figma design exists) | 10 |
| No design | 9 |
| Later (P1/P2 or waiting on a decision) | 19 |

Build order: Home desktop (done), Inbox (done), Orders (done), Catalog (done), ignore list and WhatsApp settings (done), Money and plans (done), AI settings and Settings (done), states, then the no-design P0 screens (Forgot password, Notification center, Money overview, Chat mode, Account, Landing, Features, How it works).

## Public, account and legal

| Screen | Priority | Status | Notes |
|---|---|---|---|
| Landing | P0 | No design | Route exists as the public home. |
| Features | P0 | No design | |
| How it works | P0 | No design | |
| Pricing | P0 | Later | Waits on final plan names, prices and limits (UI/UX plan, open question 1). |
| About, Blog, Help center, Contact | P1 | Later | |
| Terms of Service, Payments Terms, Credits and Subscription, Acceptable Use, Data Processing, Privacy Policy, Buyer privacy | P0 | Built, no design | Text from the Legal Pack. Shown as Draft until the blanks are filled and a lawyer has reviewed it. Counted as one screen. |
| Log in | P0 | Built, no design | |
| Sign up | P0 | Built | This is the onboarding Create account step. |
| Forgot password | P0 | No design | |
| Verify email | P0 | No design | Only needed if Neon Auth requires email verification. |
| Accept team invite | P1 | Later | |

## Onboarding

| Screen | Status | Notes |
|---|---|---|
| Welcome | Built | Desktop layout is ours: brand panel and a sample chat. |
| Create account | Built | Neon Auth sign-up, Part 8 tick boxes, consent log. |
| Store profile | Built | Required. Creates the store through the API. |
| Link WhatsApp | Built | Live: calls `/whatsapp/pair` and checks `/whatsapp/status` every 2 s. Shows the real pairing code, or the real QR code as a scannable image. Moves on when WhatsApp reports the link. |
| Protect chats | Built | Part 8 tick box, consent log. |
| First products | Built | Not yet calling the products API. |
| AI personality | Built | Not yet saved to the API. |
| Payout | Built | Part 8 tick box. Live: `/banks`, account name check, `/payout-setup`. Same form as Settings > Payout bank account. |
| Test AI | Built | Mock replies until the sandbox endpoint exists. |
| Go live | Built | Part 8 tick box. Not yet calling go-live. |
| Choose plan | Later | Removed from onboarding by the founder (2026-12-07). New stores start on the trial. |
| Live buyer preview on the right (desktop) | To build | Asked for in the UI/UX plan's onboarding layout. Desktop currently shows the step list on the left. |

## Home and notifications

| Screen | Status | Notes |
|---|---|---|
| Home dashboard (phone) | Built | Figma 27:2252. |
| Home dashboard (desktop) | Built | Figma "Venddly Web · Home" (27:1606): 4 stat cards, Needs you queue, setup list. The sidebar and top bar now match the Figma frame. |
| Home: setup incomplete, AI paused, WhatsApp disconnected | To build | Status strip and banners exist. The Figma variants still need checking. |
| Home loading | To build | |
| Status strip and global banners | Built | |
| Notification center | No design | |
| Zinc daily briefing | Built | A card on Home. |

## Inbox

Phone: list, then the chat full screen (no app header or tabs). Desktop: three columns, list, chat, customer. Live updates come over the WebSocket, with a 20 s refresh as a fallback.

| Screen | Status | Notes |
|---|---|---|
| Conversation list (phone; desktop three columns) | Built | Figma 27:2256 and 27:1611. |
| Inbox empty | Built | Figma 29:1399. |
| Inbox loading | Built | Figma 29:1472. |
| Inbox: WhatsApp disconnected | Built | Figma 29:1545. |
| Conversation: AI replying | Built | "Take over" button. |
| Conversation: Needs you | Built | Figma 29:1347. |
| Conversation: You're replying (takeover) | Built | Figma 27:2260, with the "Sent" check. |
| Conversation: AI resumed | Built | Figma 27:2264. |
| Conversation: Reply draft | Built | Composer. |
| Chat options (mark personal, ignore list, pause) | Built | Figma 29:1373. Block number left out: the API has no endpoint (api_requests #17). |
| Inbox after sending, after resuming AI, while drafting | Built | |
| Customer and cart side panel (desktop) | Built | |
| Search | Built | |
| Quick replies | To build | |

## Orders

Phone: list, then the order full screen. Desktop: list table with the order on the right (Figma 27:1616).

| Screen | Status | Notes |
|---|---|---|
| Order list, To pay / To ship / Done filters | Built | Figma 27:2268, 32:2254. |
| Orders empty, offline, could not load | Built | Figma 29:1826, 29:1887, 29:1948. |
| Order detail: Paid (delivery steps, mark packed / out for delivery / delivered) | Built | Figma 27:2272. |
| Order detail: Awaiting payment (stock reserved) | Built | Figma 29:1789, web 29:2673. |
| Payment link resent | Built | Figma 32:1758. |
| Refund | Built | Figma 31:1863. |
| Refund after payout | Built | Figma 31:1900. Same 24-hour rule as the API. |
| Dispute notice | Built | Figma 31:1974. Proof upload to R2, Send proof, Accept the dispute. |
| Order blocked by limit | Built | Figma 31:2139. Request a higher limit, split into two payments, or cancel. |
| Late cancellation | Later | Bookings and deposits are not in the schema yet. |
| Manual order, Receipt, Delivery and rider details (P1) | Later | |

## Catalog

| Screen | Status | Notes |
|---|---|---|
| Product list (phone list, desktop table) | Built | Figma 27:2276, 27:1621. Search. |
| Catalog empty | Built | Figma 29:1729, 29:2589. |
| Add product | Built | Figma 29:1618, web 29:2421. Photo upload through R2. |
| Add product: price required | Built | Figma 29:1655. |
| Product detail and edit | Built | Figma 29:1692, web 29:2505. Hidden products stay in your list with a Hidden badge. |
| Cancellation policy | Built | Figma 31:2176. Options and rules from the Legal Pack, Part 2 section 14. The fee cap is still blank in the pack. |
| Bulk upload, Quick stock sheet, Categories, Variants editor (P1) | Later | |

## Customers

| Screen | Priority | Status |
|---|---|---|
| Ignore list (Protected chats) | P0 | Built |
| Customer list | P1 | Later |
| Customer profile | P1 | Later |

## Money, plans and payouts

| Screen | Status | Notes |
|---|---|---|
| Money overview (sales and credits side by side) | No design | The Payouts and Plan and credits frames cover parts of it. |
| Plan and credits | Built | Figma 27:2284, web 27:1626. Usage bar, products, invoices, links. Plan route `/app/plan` (Loop A only). |
| Choose or compare plans | Built | Figma 31:1230, web 31:2262. Starter and Pro go to Paystack with the Part 8 auto-renew tick box; Free and Pay as you go switch at once, but only when not on a paid plan: a paid plan must be cancelled first (founder, 2026-12-08). |
| Over plan limit | Built | Figma 31:1294. Shown on Plan and credits when the plan is in its extra allowance. |
| Pay as you go balance | Built | Figma 31:1358. Exact credit count, never a percentage. |
| Top up credits | Built | Figma 31:1422, web 31:2341. Part 8 expiry tick box, then Paystack. |
| Renewal settings | Built | Figma 31:1459, web 31:2420. Shows the card on file. |
| Credits expiring | Built | Figma 31:1496. Shown when credits expire within 7 days. |
| Out of credits | Built | Figma 31:1560. |
| Invoices | Built | Figma 31:1624. |
| Cancel plan | Built | Figma 31:1688. |
| Payouts | Built | Figma 31:1725, web 31:2499. Lists payout batches; per-order rows need api_requests #20. Route `/app/money` (Loop B only). |
| Store level | Built | Figma 31:2075, web 31:2950. Clean orders and days, e.g. 2 of 5 and 8 of 14. |
| Money owed | Built | Figma 31:1937, web 31:3057. Pay now goes to Paystack (`/money/debt/pay`). |
| Bank transfer account | Built | Figma 31:2011, web 31:2871. Recent transfers need an endpoint (#20). |
| Settlements list | Built, no design | All payouts, `/app/money/settlements`. |
| Credit usage history and ledger | Built, no design | Credit history, `/app/plan/credits`. |
| Payout options and faster payout review | Later | Not offered at launch (Legal Pack Part 2). |

## AI settings and settings

| Screen | Status |
|---|---|
| Store settings | Built |
| AI settings home | Built (phone hub; desktop shows profile and rules together, Figma 31:4983) |
| AI personality | Built |
| AI rules | Built (when to ask you, working hours, rules the AI learned) |
| Away message | Built |
| Review AI replies | Built. Waits on a review queue endpoint (api_requests #21); shows "Not available yet" until then |
| WhatsApp connection | Built |
| Disconnect WhatsApp | Built |
| Pairing code, pairing code expired, new pairing code, reconnected | Built |
| Delivery zones | Built. Edit replaces the zone until there is an update endpoint (#21) |
| Payout bank account | Built |
| Notification settings | Built |
| Team access | Built |
| Invite a teammate | Built |
| Privacy and legal | Built. Download my data waits on #21 |
| Consent log | Built. Waits on a consent list endpoint (#21) |
| Delete account review | Built, no design. Waits on #21 |
| Guardrails and business hours | Built, no design (inside AI rules and Working hours) |
| Chat mode and pause timer | No design. Waiting on what each mode means (question for the founder) |
| Account settings | No design |
| Storefront settings (P1) | Later |

## States

| Screen | Status |
|---|---|
| Generic error | To build |
| Offline | To build |
| WhatsApp disconnected (blocking) | To build |
| Session expired | To build |
| Form error | To build |
| Maintenance | To build |

## Buyer pages

| Screen | Status | Notes |
|---|---|---|
| Order tracking | Built, no design | Shows "Sold by [store]". |
| Receipt | Later | |
| Storefront home and product page | Later | Launch scope is still open (UI/UX plan, open question 5). |
| WhatsApp messages (greeting, payment link, receipt and others) | Not web | Built by the AI engine (Antigravity). |

## Help, insights and admin

| Screen | Priority | Status |
|---|---|---|
| Platform guide | P1 | Later |
| Zinc support chat | P1 | Later |
| Contact support | P1 | Later |
| What is new | P1 | Later |
| Insights: overview, funnel, top products, busiest hours | P1 | Later |
| Venddly admin | P1 | Later (a separate app) |

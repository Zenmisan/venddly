# Venddly web UI status

What is built in `apps/web` and what is left. Source lists: `docs/reference/Venddly_UI_UX_Plan_Screens_Flows_and_Gaps.pdf` ("All screens, by area") and the Figma file "Vendly Design" (pages Screens (Phone) 1:5, Screens (Desktop) 1:6, Buyer and WhatsApp 1:7).

Updated: 2026-12-07. Every screen ships with a phone and a desktop layout.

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
| Built | 28 |
| Built, no design | 3 |
| To build (Figma design exists) | 57 |
| No design | 12 |
| Later (P1/P2 or waiting on a decision) | 17 |

Build order: Home desktop (done), Inbox (done), Orders, Catalog, ignore list, Money and plans, AI settings and Settings, states, then the no-design P0 screens (Forgot password, Notification center, Money overview, Settlements, Credit history, Guardrails, Chat mode, Account, Landing, Features, How it works).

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
| Payout | Built | Part 8 tick box. Mock banks until it is wired to `/banks`. |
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

| Screen | Status |
|---|---|
| Order list, To pay filter | To build |
| Orders empty, offline, could not load | To build |
| Order detail: Paid | To build |
| Order detail: Awaiting payment | To build |
| Payment link resent | To build |
| Refund | To build |
| Refund after payout | To build |
| Dispute notice | To build |
| Order blocked by limit | To build |
| Late cancellation | To build |
| Manual order, Receipt, Delivery and rider details (P1) | Later |

## Catalog

| Screen | Status |
|---|---|
| Product list | To build |
| Catalog empty | To build |
| Add product | To build |
| Add product: price required | To build |
| Product detail and edit | To build |
| Cancellation policy | To build |
| Bulk upload, Quick stock sheet, Categories, Variants editor (P1) | Later |

## Customers

| Screen | Priority | Status |
|---|---|---|
| Ignore list (Protected chats) | P0 | To build |
| Customer list | P1 | Later |
| Customer profile | P1 | Later |

## Money, plans and payouts

| Screen | Status | Notes |
|---|---|---|
| Money overview (sales and credits side by side) | No design | The Payouts and Plan and credits frames cover parts of it. |
| Plan and credits | To build | |
| Choose or compare plans | To build | |
| Over plan limit | To build | |
| Pay as you go balance | To build | |
| Top up credits | To build | Uses the Part 8 tick box. |
| Renewal settings | To build | Uses the Part 8 auto-renew tick box. |
| Credits expiring | To build | |
| Out of credits | To build | |
| Invoices | To build | |
| Cancel plan | To build | |
| Payouts | To build | |
| Store level | To build | |
| Money owed | To build | |
| Bank transfer account | To build | |
| Settlements list | No design | |
| Credit usage history and ledger | No design | |
| Payout options and faster payout review | Later | Not offered at launch (Legal Pack Part 2). |

## AI settings and settings

| Screen | Status |
|---|---|
| Store settings | To build |
| AI settings home | To build |
| AI personality | To build |
| AI rules | To build |
| Away message | To build |
| Review AI replies | To build |
| WhatsApp connection | To build |
| Disconnect WhatsApp | To build |
| Pairing code, pairing code expired, new pairing code, reconnected | To build |
| Delivery zones | To build |
| Payout bank account | To build |
| Notification settings | To build |
| Team access | To build |
| Invite a teammate | To build |
| Privacy and legal | To build |
| Consent log | To build |
| Guardrails and business hours | No design |
| Chat mode and pause timer | No design |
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

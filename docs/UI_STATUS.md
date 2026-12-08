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
| Built | 82 |
| Built, no design | 21 |
| To build (Figma design exists) | 0 |
| No design | 0 |
| Later (P1/P2 or waiting on a decision) | 17 |

Build order: every P0 screen with a Figma design, and the P0 screens without one, is built (2026-12-08). What is left is marked Later (P1/P2 or waiting on a decision).

## Public, account and legal

| Screen | Priority | Status | Notes |
|---|---|---|---|
| Landing | P0 | Built, no design | Rebuilt 2026-12-08 after the Hallmark audit: demo video hero, scroll-synced "one sale" story with the demo phone, personal-chat section, pricing teaser. No invented numbers or testimonials. |
| Features | P0 | Built, no design | |
| How it works | P0 | Built, no design | |
| Pricing | P0 | Built, no design | Reads the public `GET /billing/plans`, so prices change in one place (`packages/payments`) for this page and the in-app plan screens. Unset prices show "Coming soon". |
| Contact | P1 | Built, no design | Support and sales email. Add a support WhatsApp number once confirmed. |
| About, Blog, Help center | P1 | Later | |
| Terms of Service, Payments Terms, Credits and Subscription, Acceptable Use, Data Processing, Privacy Policy, Buyer privacy | P0 | Built, no design | Text from the Legal Pack. Shown as Draft until the blanks are filled and a lawyer has reviewed it. Counted as one screen. |
| Log in | P0 | Built, no design | |
| Sign up | P0 | Built | This is the onboarding Create account step. |
| Forgot password | P0 | Built, no design | Neon Auth reset email, then Reset password (`/reset-password?token=`). Never says whether an email has an account. |
| Verify email | P0 | Built, no design | Handles the email link, the confirmed state and "check your email" with resend. |
| Accept team invite | P1 | Built, no design | `/invite/:inviteId`: log in or sign up, then come back; accept; expired, wrong email and already-on-team states. Needs the accept route (api_requests #23). |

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
| Live buyer preview on the right (desktop) | Built, no design | Third column at 1280 px and up: a WhatsApp chat that updates with the store name, AI name, tone and first product. Hidden on steps that have their own chat preview. |

## Home and notifications

| Screen | Status | Notes |
|---|---|---|
| Home dashboard (phone) | Built | Figma 27:2252. |
| Home dashboard (desktop) | Built | Figma "Venddly Web · Home" (27:1606): 4 stat cards, Needs you queue, setup list. The sidebar and top bar now match the Figma frame. |
| Home: setup incomplete, AI paused, WhatsApp disconnected | Built | Figma has no separate Home frames for these; they are the status strip and banners (tested in `deriveStatusStrip`). |
| Home loading | Built | Figma 29:2009. Home also shows an error with Try again if it cannot load. |
| Status strip and global banners | Built | |
| Notification center | Built, no design | Bell with unread count in the header; grouped Today, Yesterday, Earlier; Mark all read; each alert opens what it is about. |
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
| Quick replies | Later | No Figma frame and no API. The "Reply draft" frame (32:1733) needs an AI draft endpoint (api_requests #22). |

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
| Money overview (sales and credits side by side) | Built, no design | Two separate cards at the top of Payouts: sales paid to your bank, and the AI plan paid to Venddly. |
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
| Review AI replies | Built. Mark wrong and teach saves an AI rule on the server |
| WhatsApp connection | Built |
| Disconnect WhatsApp | Built |
| Pairing code, pairing code expired, new pairing code, reconnected | Built |
| Delivery zones | Built |
| Payout bank account | Built |
| Notification settings | Built |
| Team access | Built (change role, remove teammate) |
| Invite a teammate | Built |
| Privacy and legal | Built |
| Consent log | Built |
| Delete account review | Built, no design |
| Guardrails and business hours | Built, no design (inside AI rules and Working hours) |
| Chat mode and pause timer | Built, no design (modes defined by Antigravity, 2026-12-08) |
| Account settings | Built, no design (name, phone, marketing emails, password reset, sign out; open to every role) |
| Storefront settings (P1) | Later |

## States

| Screen | Status |
|---|---|
| Generic error | Built (Figma 16:2267) |
| Offline | Built (Figma 16:2277): banner on every merchant page, saved data stays on screen |
| WhatsApp disconnected (blocking) | Built (Figma 16:2297): red status strip and the Inbox disconnected screen |
| Session expired | Built (Figma 16:2308): any 401 shows "You were signed out"; Sign in returns to the same screen |
| Form error | Built (Figma 16:2317): field errors and a save-failed banner on every form |
| Maintenance | Built (Figma 16:2327): any 503 shows "Back in a few minutes" |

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
| Contact support | Built, no design (public Contact page) |
| What is new | P1 | Later |
| Insights: overview, funnel, top products, busiest hours | P1 | Later |
| Venddly admin | P1 | Later (a separate app) |

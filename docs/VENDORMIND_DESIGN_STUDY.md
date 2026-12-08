# VendorMind design study and the Venddly interpretation plan

> **Superseded 2026-12-08.** The founder rejected the "interpretation" in Parts 3 to 5. Venddly now copies VendorMind's design directly (see `.agents/tracks/vendormind_design_port_20261208/spec.md`). Parts 1 and 2 (the study) still apply.

Date: 2026-12-08. Source studied: `~/Projects/vendormind/dashboard` (React 19, Vite, Tailwind v4 import, framer-motion, Lenis). It was run locally with sign-in faked, and every screen was screenshotted at 1440 px and 390 px.

The goal is to keep Venddly's logic, flows and edge-case screens, and give them VendorMind's look and feel. This is an interpretation, not a pixel copy: VendorMind's design DNA applied to Venddly's screen set, with VendorMind's weak spots fixed.

---

## Part 1. What VendorMind is made of

### 1.1 Design tokens (`src/index.css`, "Electric Indigo & Amber Warmth")
| Role | Value |
|---|---|
| Page | `#0A0A0F` (near-black, blue-violet tint) |
| Surface 1 / 2 | `#13131A` / `#1C1C28` (raised) |
| Border | `#2A2A3D`, subtle `rgba(255,255,255,0.05)` |
| Text 1 / 2 / 3 | `#F1F0FF` / `#A09DC0` / `#6B6890` (lavender-tinted greys) |
| Brand | Indigo `#6366F1`, hover `#4F46E5`, light text `#818CF8`, dim `rgba(99,102,241,0.12)` |
| Status | success `#10B981`/`#34D399`, warning `#F59E0B`/`#FCD34D`, danger `#EF4444`/`#FCA5A5`, each with a 12% tint background |
| Second accent | amber `#F59E0B`; info blue `#3B82F6`; violet `#8B5CF6`; teal `#14B8A6` (stat-tile icon colours) |
| Radius | 8 / 12 / 16 / 20 px |
| Shadows | xs to lg, all black and fairly heavy, plus `--shadow-brand` indigo glow |
| Fonts | Plus Jakarta Sans (display, 700 to 900, tight tracking), Inter (body), JetBrains Mono (numbers, IDs, phones, via `.mono` + tabular-nums) |
| Base size | `html { font-size: 15px }` (13.5 px under 420 px) |

The app shell adds two very faint radial washes, green top-left and blue bottom-right, over the black page.

### 1.2 Component vocabulary (CSS classes, used with inline styles)
- **Card / card-raised:** surface, 1 px border, 12 to 16 px radius, shadow.
- **Stat card:** a 38 px tinted icon tile (each metric gets its own hue), a big mono value (1.875 rem, 700, -0.03em), a label, and a small sub-line. On hover a 2 px indigo gradient hairline fades in along the top and the card lifts 1 px.
- **Buttons:**
  - `btn-primary`: indigo gradient, glow shadow, Plus Jakarta 700, lifts on hover.
  - `btn-secondary`: outline, indigo on hover.
  - `btn-ghost`: surface with border, used for Refresh, View all, Export CSV.
- **Badge:** pill, 0.72 rem, 600, tinted background with matching text and an optional icon (status pills, "24H BRIEFING", "WhatsApp agent online").
- **Filter pills:** square-ish 8 px; the active one is a solid indigo fill. Conversations uses rounded outline pills instead.
- **Data table:** uppercase 0.72 rem headers on the raised surface, 0.875 rem rows, subtle row dividers, hover tint, mono money and IDs.
- **Input:** surface, border, and a 3 px indigo glow ring on focus.
- **Skeleton:** shimmer gradient.
- **Empty state:** 56 px icon tile, bold line, muted line.
- **Drawers and modals:** right slide-over (440 px) over a blurred backdrop for order detail; centred modals for add/edit product and WhatsApp reconnect.
- **Motion:** staggered `fadeUp` on page sections (0.05 s steps), Lenis smooth scroll on the landing page, word-by-word hero reveal, and framer-motion tilt plus float on the 3D phone. `prefers-reduced-motion` is respected for the reveals.

### 1.3 App shell
- **Sidebar (224 px):**
  - Logo row with a bottom border.
  - Uppercase micro section labels: STORE, SETUP, WALLET.
  - Links with a 15 px icon and 0.875 rem text, muted lavender. The active link gets an indigo tint and a 2 px left indigo border.
  - Footer: Wallet, theme toggle, Sign out.
- **Page header:**
  - An optional status badge above the title ("WhatsApp agent offline" plus a Reconnect button).
  - Title in Plus Jakarta 800, 1.75 rem.
  - "Last updated 10:55 PM" under the title.
  - A ghost Refresh button on the right, plus page actions (Export CSV, Add product, Upload Excel).
- **Content:** padded 2 rem by 2.5 rem. Sections fade up in a staggered order.

### 1.4 Screen patterns
| Screen | Composition |
|---|---|
| Overview | Status badge + title + refresh, AI Business Advisor card (gradient, briefing text with a left accent bar, metric chips, inline Q&A), 4 stat tiles, then Revenue this week (bar chart) beside a Conversion funnel (bars), then Recent conversations (wide) beside Alerts + Quick actions (narrow). |
| Conversations | Full-height 3 panes: list (300 px: search, All/Active/Handoff pills, rows with avatar initials, mono phone, last message, status pill), chat (header with avatar, status dot, Take over / Resume bot, bubbles, composer or "AI is managing this chat" bar), and summary (240 px: AI summary, chat info). |
| Orders | 4 status stat tiles, toolbar card (search + status pills + data note), table (ID mono + date, customer, items, total mono, status pill with icon, payment, View), right drawer with detail and status actions. |
| Catalog | 4 stat tiles (total, in stock, low stock, AI-indexed), toolbar with search, stock pills and a grid/list toggle, product cards (thumbnail with a stock-colour dot, name, mono price, stock pill, AI tick, edit/delete), sortable table view, add/edit modals, Excel upload dropzone. |
| Insights | Hero summary card (gradient tint, "AI Business Analyst" badge, period pills), 4 metric tiles with tone colours, suggested-question chips, then Business signals (tone-striped cards, numbered recommendations, product performance) beside a 420 px AI chat panel. |
| Wallet | Big balance hero card (mono amount, status badge), top-up card with preset chips, billing rates list, transaction history. |
| Settings | Vertical tab list in a card (Business profile, Agent persona, Wallet, Danger zone) beside a raised content card. |
| Onboarding | Two cards: a left stepper (numbered steps with sublabels, quick tip box) and the right step form. Logo bar with "Skip to dashboard". |
| Landing | Floating nav, then hero (green badge pill, 3-line headline with gradient words, CTAs, micro-stats, 3D tilting phone with floating stat chips and glow orbs), proof bar, Problem (3 cards + callout), How it works (3 steps), demo (phone again), Features (6 cards), Why us (3 pillars), stats band, pricing (3 cards, featured middle), final CTA, 4-column footer, floating demo chat widget. |

### 1.5 Why it feels "miles ahead"
1. **It's dark and layered.** Three surface levels plus heavy shadows give depth; Venddly is light and flat.
2. **It shows numbers first.** Every page opens with stat tiles, charts or a hero card before any list, so the product looks alive even with little data.
3. **It's visually rich.** A different icon colour per metric, status pills everywhere, mono numbers, and an indigo glow on the primary action.
4. **It's dense.** A smaller base size (15 px) and tighter spacing fit more on screen, so it reads like a pro tool.
5. **It moves.** Staggered fade-ups, a 3D phone and smooth scrolling.
6. **The AI is visible.** The advisor card, AI summary, "AI-indexed" and "AI is managing this chat" keep the AI on screen.

### 1.6 What not to carry over (found in the code)
- **Invented data:**
  - The overview chart bars (Mon to Today) and funnel percentages (78 / 52 / 30%) are hard-coded, and "Best day: Sat" and "Total … est." are made up.
  - The landing page claims "Trusted by vendors in Lagos, Abuja, Port Harcourt, Accra", "10 min setup", "0.4s avg reply", "40% of customer inquiries", "₦0 sales missed".
  - Orders and Catalog fall back to sample rows.
  - Venddly only shows real data (or clearly labelled demo data).
- **No real light mode:** the toggle switches a class, but `:root` and `html.dark` hold the same dark values.
- **Weak phone layout:**
  - The sidebar turns into two horizontally scrolling tab rows at the top.
  - Stat tiles stack one per row (four screens of scrolling).
  - Tables scroll sideways.
  - Charts get squashed.
- **Messy code:**
  - Almost everything is inline `style={{…}}` with hard-coded colours.
  - Leftovers from an earlier green theme (`rgba(22,163,74,…)`, `#16a34a`) are mixed into the indigo one: filter pills, selected chat rows, AI summary, "View all", success panels.
  - There are `!important` overrides.
- **Things Hallmark flags as AI tells:** gradient text in the headline, glow shadows on dark, ambient glow orbs, a heavy 3-column feature grid, and emoji ticks ("✓✓", "⚠ Top up soon").

---

## Part 2. How Venddly is built (why this is mostly a re-skin)

- **Tokens:**
  - Every colour goes through semantic tokens in `apps/web/src/styles.css` (`--vd-*`), mapped to Tailwind names (`bg-surface`, `text-fg-secondary`, `border-line`, `bg-accent`, etc.).
  - Counted usage: `text-fg-secondary` 334, `border-line` 175, `bg-surface` 110, `text-accent` 85, `bg-subtle` 70, `bg-accent-subtle` 61.
  - Changing the token values restyles nearly every screen at once.
- **Shared components:** `components/ui/` holds Button (35 files use it), Banner (27), Card (19), Badge (17), Input (16), Skeleton (15), StatCard, EmptyState, Toggle, Switch, Select, Checkbox, IconButton and ChatBubble. Restyling these carries the vocabulary everywhere.
- **Shell:** `layouts/MerchantLayout.tsx` (sidebar, desktop top bar, phone header, bottom tabs, status strip), `ScreenHeader`/`ScreenFooter`, `StateScreen`.
- **Scope:** 43 page files covering 103 built screens, all with phone and desktop layouts, plus loading, error and empty states.
- **Note:** `packages/shared` also holds `VENDDLY_COLORS` tokens synced with Figma (Antigravity's package, for the future mobile app). The web re-skin does not touch it. If the new look becomes the brand, Antigravity updates the shared tokens in their own track.

---

## Part 3. The Venddly interpretation

### 3.1 Principles
1. **Keep VendorMind's DNA:**
   - Dark, layered near-black surfaces.
   - Plus Jakarta Sans display with Inter body.
   - Mono numbers.
   - Tinted icon stat tiles.
   - Status pills.
   - Numbers-first page openings.
   - The visible AI.
   - Dense, pro-tool spacing.
   - Staggered entrance.
2. **Keep Venddly's substance:**
   - Every flow and edge state.
   - Plans and credits kept apart from payouts.
   - Consents, roles, disputes, maintenance and offline states.
   - Real data only.
3. **Fix VendorMind's gaps:**
   - A real light theme.
   - A proper phone design (bottom tabs, horizontally scrolling stat strip, card lists instead of tables).
   - Tokens and components instead of inline styles.
   - One accent family, with no leftover green from the old theme.
   - No invented numbers.
4. **Tame the AI tells, keep the energy:**
   - Solid headline with an accent colour on one phrase instead of gradient text.
   - A single subtle glow on the primary button only.
   - One faint radial wash on the shell instead of floating orbs.
   - No emoji ticks; Lucide icons only.

### 3.2 Token map (Venddly name → new value, dark)
| Venddly token | New dark value | From VendorMind |
|---|---|---|
| `--vd-bg-page` | `#0A0A0F` | `--bg` |
| `--vd-bg-surface` | `#13131A` | `--surface` |
| `--vd-bg-subtle` | `#1C1C28` | `--surface-raised` |
| `--vd-border-default` | `#2A2A3D` | `--border` |
| `--vd-text-primary` | `#F1F0FF` | `--text` |
| `--vd-text-secondary` | `#A09DC0` | `--text-2` |
| new `--vd-text-tertiary` | `#6B6890` | `--text-3` |
| `--vd-accent-default` | `#6366F1` (or Venddly green, see decision 1) | `--brand` |
| new `--vd-accent-text` | `#818CF8` | `--text-accent` (readable accent text on dark) |
| `--vd-accent-subtle` | `rgba(99,102,241,0.15)` | `--bg-accent` |
| `--vd-status-*` | emerald / amber / red text values + 12% tints | `--text-*`, `--bg-*` |
| new chart hues | blue `#3B82F6`, violet `#8B5CF6`, teal `#14B8A6`, amber `#F59E0B` | stat-tile icon hues |

Light theme, which VendorMind never had: paper `#F7F7FB`, surface `#FFFFFF`, raised `#F1F1F7`, border `#E3E3EE`, text `#14131F` / `#55526E` / `#7C7997`, accent indigo `#4F46E5` (AA on white), same status family at darker values. Every text and background pair is checked for 4.5:1 contrast.

Type:
- Display: Plus Jakarta Sans 700/800, tracking -0.02em.
- Body: Inter 400/500/600.
- Numbers: JetBrains Mono with tabular-nums, via a `num` utility for money, counts, IDs and phone numbers.
- Base size 15 px on desktop. Phone keeps 16 px for inputs, to avoid iOS zoom.

Radius 8 / 12 / 16 / 20. Shadows xs to lg (dark) and a softer set for light.

### 3.3 Component restyle (one pass over `components/ui`)
- **Button:**
  - Primary: solid accent, white text, Plus Jakarta 700, a soft accent glow, and a 1 px lift on hover only when reduced motion is off.
  - Secondary: outline, accent on hover.
  - Ghost: surface with border, as in VendorMind.
  - Danger: red outline.
- **Card:** surface + border + shadow-sm. New `raised` variant.
- **StatCard (rebuild):** tinted icon tile (tone: accent, success, warning, danger, info, violet, teal), mono value, label, sub, the top hairline on hover, an optional trend chip, and an optional link.
- **Badge:** pill with tone tint and an optional icon.
- **New components:**
  - `FilterPills`: active = solid accent.
  - `Toolbar`: search + pills + view toggle.
  - `DataTable`: uppercase header on the raised surface. Becomes a card list under `lg`.
  - `Drawer`: right slide-over on desktop, full screen on phone.
  - `PageHeader`: status badge, display title, "updated" line, actions.
  - `MiniBarChart` and `FunnelBars`: plain SVG/divs, real data only, empty state when there is none.
  - `AiCard`: the advisor/briefing card style with accent wash, badge and left-bar text.
- **Input, Select, Textarea:** surface, border, 3 px accent focus glow.
- **Banner:** tinted with icon. Keeps the Figma copy rules.
- **Skeleton:** shimmer.
- **EmptyState and StateScreen:** 56 px icon tile.
- **ChatBubble:** VendorMind bubble shapes (2 px corner on the sender side), mono time, "Read" via icon rather than "✓✓".

### 3.4 Shell
- **Desktop sidebar (224 px):**
  - Venddly logo row.
  - Sections: STORE (Home, Inbox, Orders, Catalog, Customers), MONEY (Payouts, Plan and credits), SETUP (AI settings, WhatsApp, Settings).
  - Footer: store/role card, theme toggle, sign out.
  - The active link gets the accent tint plus a 2 px left bar.
  - Handoff count pill on Inbox.
- **Desktop top bar:** keeps Venddly's status strip (WhatsApp, AI live, usage, plan) as VendorMind-style pills, plus the notification bell.
- **Phone:**
  - Venddly's bottom tab bar stays, restyled dark.
  - Compact top header with logo, plan pill and bell.
  - Stat tiles become a horizontally scrolling strip of 2.2 tiles.
  - Tables become card lists.
  - Full-screen flows keep `ScreenHeader`/`ScreenFooter`.

### 3.5 Screens: which VendorMind pattern each Venddly screen takes
| Venddly screen(s) | VendorMind pattern applied |
|---|---|
| Home | Overview: page header with WhatsApp and AI status badge; Zinc / AI briefing card (real `home` data only); 4 stat tiles (sales today, orders to act on, chats needing you, credits left); a 7-day sales chart and the chat-to-paid funnel only once the API provides them (otherwise those slots show tasks and alerts); recent chats beside alerts and quick actions. |
| Inbox + conversation | 3 panes on desktop: list with pills (All, Needs you, AI, Paused), chat, and a context panel (customer, cart, orders, AI summary when available). Phone: list, then full-screen chat. Take over / hand back uses VendorMind's amber/accent button pair. |
| Orders | 4 status tiles, toolbar, table, and a right drawer for quick view. The full detail pages (refund, dispute, approval) stay as routes. |
| Catalog + product | 4 stock tiles, toolbar with grid/list toggle, product cards with a stock dot; the form keeps its page layout. |
| Payouts, Plan and credits, top-up, invoices | Wallet pattern: hero balance card (sales paid to bank and credits on separate hero cards, so Loop A and Loop B stay apart), preset chips for top-up, rates list, history table. |
| Insights (currently Later) | Insights pattern once the backend has data; the AI analyst panel maps to Zinc. |
| Settings hub and sub-pages | Vertical tabs on desktop (Store, AI, WhatsApp, Team, Notifications, Privacy, Account) with a raised content card; phone keeps the list, then the full-screen page. |
| Onboarding (9 steps) | Two-card stepper (numbered steps with sublabels and a tip box) plus the step card; the buyer preview stays in the third column on `xl`. |
| Auth (log in, forgot password, verify) | Same stepper-style card on dark; no change to the flows. |
| States (maintenance, offline, 404, error) | `StateScreen` with the icon tile on dark. |
| Landing / public | VendorMind hero structure: badge pill, large Plus Jakarta headline with one accent phrase, CTAs, honest micro-line, and the 3D tilting phone running the real demo timeline (`stateAt`), with floating chips taken from the demo story, not made-up stats. Then the sale story + video, personal-chat protection, features as VendorMind cards (6, uneven sizes), live pricing (3 cards, middle featured, from `/billing/plans`), final CTA, VendorMind 4-column footer. No "trusted by", no invented stats. |

### 3.6 The chart row on Home: never empty, never fake
VendorMind fills this row with a weekly bar chart and a conversion funnel, but both are hard-coded. Venddly fills the same two slots, at the same size and weight, with real data, choosing by the store's stage:

**Left slot: "Sales this week"**
1. **Backend series available** (requested: `salesLast7Days` on `GET /stores/:id/home`): 7 bars, today highlighted, total and best day underneath.
2. **Until then:** the same chart built in the browser from the orders list (paid orders from the last 7 days, read page by page, capped at 200 orders). Same picture, real numbers.
3. **Store has never had a sale:** the 7 bar slots drawn as empty outlines with the days underneath, the headline "Your first sale shows up here", and the next setup step as a button (for example "Link WhatsApp"). It reads as "waiting", not as data.

**Right slot: depends on the store's stage**
1. **Setting up** (setup checklist not finished): a "Getting ready to sell" card. Progress ring (for example 3 of 5), the checklist with ticks, and the next step as the main button. Real data from `setupChecklist`.
2. **Live:** a "Needs you" card in VendorMind's funnel style. One bar per kind (chats waiting for you, orders to approve, disputes, low stock), each with its count, tone colour and a link. When everything is zero: a calm "All clear" state with the last time the AI handled a chat.
3. **Funnel available** (requested: chats, carts, checkouts started, paid for 7 days): the chat-to-paid funnel replaces the "Needs you" card, which moves down beside Recent chats.

The same rule applies on every page: empty slots show the next useful action or an honest empty state, at full size, never placeholder numbers.

**Backend asks (filed in `api_requests.md` #24):**
- `salesLast7Days` (per-day sum and count for paid orders).
- `funnel7d` (conversations, carts, checkouts, paid).
- `todaySalesChangePct` (today against yesterday, for the trend chip).
- Also listed in `VENDORMIND_FEATURE_INVENTORY.md`: AI briefing generator, insights, AI-indexed count.

---

## Part 4. Build plan (phases, each verified before the next)

1. **Foundation:**
   - New tokens (dark + light), fonts (Plus Jakarta Sans, Inter, JetBrains Mono via `@fontsource`), radius and shadow scale, `num` utility.
   - Contrast test (unit test over the token pairs).
   - Restyle all `components/ui`, plus the new FilterPills, Toolbar, DataTable, Drawer, PageHeader, MiniBarChart, FunnelBars and AiCard.
   - A `/dev/components` gallery page (all components, all states, both themes) for review.
2. **Shell:** sidebar, top bar, phone header and tabs, status pills, page header. Screenshot every screen to see what the token swap alone achieved.
3. **Core screens:** Home, Inbox, Orders, Catalog (the four VendorMind showcase screens).
4. **Money, Plan, Settings, Onboarding, Auth, States.**
5. **Public pages:** Landing (3D demo phone), Features, How it works, Pricing, Contact.
6. **Remaining screens:** customers, refunds, disputes, AI settings sub-pages, notification center, account and others, checked one by one.
7. **Verification:**
   - Typecheck, tests, build.
   - Screenshots of all 103 screens at 390 and 1440 px in both themes.
   - Hallmark audit + contrast check.
   - `docs/UI_STATUS.md` updated with "restyled" per screen.

---

## Part 5. Founder decisions (2026-12-08)
- **Accent:** VendorMind indigo. The logo stays green.
- **Theme:** dark by default, with a switch for a real light mode.
- **Reference:** the code and this document replace the Figma file.
- **Landing:** both. Keep the 3D tilting phone driven by the real demo timeline, and drop every unverified stat and the "trusted by" line.

Original questions:
1. **Accent:** VendorMind indigo (`#6366F1`), or Venddly green on VendorMind's dark surfaces? The logo is green either way.
2. **Themes:** dark by default with a real light theme (recommended), or dark only like VendorMind?
3. **Figma:** this replaces the "Vendly Design" Figma look as the reference. OK to treat the code (and this document) as the design source from now on?
4. **Landing:** keep VendorMind's 3D tilting phone (recommended, driven by the real demo), and drop its unverified stats and "trusted by" line (recommended)?

# VendorMind: everything it can do (feature inventory)

Date: 2026-12-08. Read from the code, not the docs: `~/Projects/vendormind/src` (backend), `dashboard/src` (web app) and `prisma/schema.prisma`. VendorMind's own `docs/STATUS.md` is out of date: it still describes Paystack payment links, but the agent now pays through BMONI.

Status key:
- **Live:** the code path really runs.
- **Partial:** it works but has a stub or shortcut.
- **Mock:** the UI only, or hard-coded.
- **Venddly:** whether Venddly already has it (from a check of `apps/`, `packages/`).

---

## 1. WhatsApp connection (`src/fleet/`)
| Feature | Status | Venddly |
|---|---|---|
| Baileys multi-device socket per vendor, auth state saved in Postgres | Live | Yes (Baileys v7, Redis auth cache) |
| Link by QR code, or by **phone pairing code** (8-character code, no camera needed) | Live | Check: QR yes, pairing code to confirm |
| Reset session (wipe auth, get a new QR) | Live | Relink flow yes |
| Auto-reconnect with exponential backoff (1 s up to 30 s), mutex against duplicate reconnects | Live | Yes |
| **Stale-message guard:** after a reconnect, skip messages older than the disconnect time so the bot does not answer a flood of old chats | Live | Yes |
| Duplicate message-ID skip | Live | Yes |
| Ignores groups, broadcasts, status updates, newsletters; ignores its own sent messages | Live | Yes (plus `@lid` and the fromMe auto-pause, which VendorMind lacks) |
| Picks up the customer's WhatsApp display name (`pushName`) and saves it as their name | Live | **No** |
| **Voice notes transcribed** (Groq Whisper) and handled as text | Live | Yes |
| **Location pins** read and passed to the agent | Live | Yes |
| Images and other media | Not handled ("[Media message]") | Partial |
| One shared outbound sender for all vendors | Live | Yes |
| Connection status endpoint (connected, QR, pairing code) for the dashboard | Live | Yes |

## 2. The AI sales agent ("Zinc", `src/shared/agent.service.ts`)
| Feature | Status | Venddly |
|---|---|---|
| Tool-calling agent loop (calls tools until it has a final answer) | Live | Yes |
| Vendor-set **agent name, tone (Friendly / Professional / Energetic) and greeting** | Live | Partial (AI settings exist; check name and tone) |
| **Personal-chat filter:** an LLM classifier decides "business or personal" on a new chat and stays silent for personal chat. Skipped when a chat or cart is already in progress | Live | Yes, but keyword-based (state machine), not an LLM |
| Tool `searchCatalog`: **semantic search** (pgvector, OpenAI embeddings) with keyword fallback | Live (needs OpenAI key) | Keyword search only |
| Tool `addToCart` with live stock check (stock minus reserved) | Live | Yes |
| Tool `searchDocuments`: answers from **vendor documents** (policies, FAQs, product details) by semantic search | Live, but no UI to add documents | **No** (no document or knowledge-base model) |
| Tool `checkDelivery` | **Stub:** always "flat ₦2,000" | Venddly has real delivery zones |
| Tools `checkCustomerWallet`, `checkCustomerBalance`, `getFundingInstructions`, `executePayment` (BMONI, see §4) | Live against the BMONI dev API | No (Venddly uses Paystack) |
| Tool `handoff`: AI hands the chat to a human (Redis flag, 1 hour) | Live | Yes |
| **Two-level memory:** last messages plus an LLM-written rolling summary per customer | Live | Partial (summary in agent; check that it persists) |
| **LLM fallback chain:** Groq Llama 3.3 70B, then AgentRouter, Gemini, Claude, then Groq 8B as a last resort | Live | Yes (`llmRouter.ts`) |
| Mock agent (canned replies when no AI keys are set) | Live | Mock mode yes |

## 3. Message pipeline and protections (`src/workers/inboundProcessor.ts`)
Order of checks for every incoming message:
1. **Per-customer flood limit:** more than 10 messages a minute from one customer and the rest are dropped. **Venddly:** check (it has a per-IP limit on public endpoints).
2. **Catalog-readiness gate:** if less than 80% of products are AI-indexed, the customer gets "we're preparing our catalog" (once per 6 hours) and the AI stays off. **Venddly: no.**
3. **Wallet check:**
   - Balance under the warning level triggers a low-balance alert (log only; no email).
   - Overdraft down to −2.50 still works but sends a polite "getting a team member" pause and hands the chat to a human.
   - Below that, the bot is blocked.
   - **Venddly:** has credits and stage caps instead.
4. Customer created, or name updated.
5. Customer BMONI wallet created in the background.
6. Handoff active: the bot stays silent.
7. Message saved straight away (so the dashboard updates), agent runs, reply queued.
8. **Per-message charging:** inbound, LLM and outbound each deduct a small amount from the vendor wallet.

## 4. Payments and money
| Feature | Status | Venddly |
|---|---|---|
| **BMONI cNGN smart wallets:** every customer and vendor gets an on-chain stablecoin wallet plus a **dedicated NGN virtual bank account** (Wema) to fund it | Live against BMONI's dev server | No |
| **In-chat payment:** customer pays from their wallet balance without leaving WhatsApp. Order created as PAID, stock decreased and cart cleared in one database transaction | Live (dev) | No (Venddly sends a Paystack link) |
| "Not enough balance": the agent sends the customer's own bank account to top up | Live (dev) | No |
| Vendor **withdraws to a Nigerian bank** (bank code, account, amount) | Live (dev) | Payouts exist (Paystack settlement) |
| Monnify: checkout URL, subaccount creation (vendor split), **signed webhook** marks the order paid, releases the reservation and sends a WhatsApp receipt | Live code, now the secondary path | Paystack equivalent yes |
| **Refunds** through Monnify (paid orders only, with a reason, refund record) | Live | Yes |
| Paystack service | Leftover, unused | — |
| **30-minute soft stock reservation:** a job releases stock, cancels the unpaid order and tells the customer | Live (only on the Monnify path) | Yes |

## 5. AI business tools for the vendor
| Feature | Status | Venddly |
|---|---|---|
| **Daily AI briefing** ("AI Business Advisor"): plain-English summary of revenue today vs yesterday (% change), orders today and pending, low-stock items, top products, new customers. Saved once per day per vendor | Live | Partial: Venddly has the `AdvisorBriefing` table and shows it on Home, but **nothing generates it** |
| **Ask the advisor:** chat Q&A about your own numbers, with history | Live | **No** |
| **Insights page** (7 or 30 days): | Live (real data) | **No** (marked Later) |
| · revenue vs previous period | | |
| · amount awaiting payment | | |
| · abandoned checkouts (₦ and count) | | |
| · low stock | | |
| · best day | | |
| · top products (units and revenue) | | |
| · "business signals" with positive / warning / critical tones | | |
| · up to 4 written recommendations (for example "restock X first") | | |
| · AI-written narrative | | |
| · ask any question about the period | | |

## 6. Catalog
| Feature | Status | Venddly |
|---|---|---|
| Add, edit and delete products (name, price, stock, description, image URL) | Live | Yes (more complete: variants, photos) |
| **Excel or CSV import with smart column matching** (recognises "item", "cost", "qty", "flavour"…; extra columns are folded into the description) | Live | Yes (upload plus a downloadable template) |
| Each product automatically **AI-indexed** (embedding job) plus a "re-index all" button | Live (needs OpenAI key) | No |
| Indexing progress (% indexed, gate passed) | Live | No |
| Pagination and sorting | Live | Yes |

## 7. Orders and conversations (vendor side)
- **Orders:**
  - List filtered by status, with pagination.
  - Status change (pending, paid, delivered, canceled).
  - Refund.
  - **CSV export.** Venddly: no CSV export.
- **Conversations:**
  - List with last message and handled-by status.
  - Full chat with the AI summary.
  - **Take over / hand back.**
  - **Send a message as a human.** Sending one automatically ends the handoff.
  - Venddly has all of this plus more: consents, ignore list, synced contacts.

## 8. Web app pages (`dashboard/src`)
| Page | What it does | Real or mock |
|---|---|---|
| Overview | Briefing card with Q&A; 4 stat tiles; weekly bars and funnel; recent chats; alerts; quick actions | Stat tiles and briefing real; **weekly chart and funnel hard-coded** |
| Conversations | 3 panels, search, filters, take over, send, AI summary | Real |
| Orders | Stat tiles, search, filters, table, side drawer, status change, CSV | Real; sample rows when empty |
| Products | Stat tiles, grid/list, sort, add/edit modals, Excel upload | Real; sample rows when empty |
| Insights | Everything in §5 | Real |
| Wallet | Balance, top-up presets, rates, history | **Top-up only adds to the number (no payment)**; history is local |
| Settings | Profile, agent persona (live greeting preview per tone), payout (BMONI wallet, withdraw to bank), danger zone | **Disconnect WhatsApp is a mock alert** |
| Onboarding | 5 steps: store, catalog, persona, WhatsApp (QR or pairing code), wallet | Real |
| Landing | Full marketing page, 3D tilting phone, pricing | Stats invented |
| **Live demo chat widget** ("Zinc") on the landing page, answering questions about the product through a real LLM | Real (`/api/demo-chat`) | Venddly: no |
| How it works, Features, Pricing, About, **Blog**, **Help (searchable FAQ)**, **Contact (form)**, **Privacy**, **Terms** | Full written pages | Venddly: Features, How it works, Pricing and Contact only; **no About, Blog, Help, Privacy or Terms** |
| `/deck`: a 2-slide pitch deck page | Minimal | — |
| **Installable app (PWA):** icons, manifest, offline cache | Live | Venddly: no |
| Light/dark toggle | Toggle only (both themes are dark) | Venddly has real themes |

## 9. Operations
- `/ops/dashboard`: queue depths (inbound and outbound), active conversations in the last 5 minutes, list of low-balance vendors. **Venddly: no ops view.**
- Health endpoints, PM2 config, Docker setup, check scripts (balance, queue, sessions, products).

---

## 10. Problems found while reading (do not carry these over)
1. **The API has no authentication.** Every `/vendors/:id/...` route trusts the ID in the URL. Anyone who guesses a number can read orders and chats, change order status, refund, or **withdraw a vendor's money to any bank**. CORS also allows every origin. (Venddly uses Neon Auth plus role checks, so it is not affected.)
2. **Free money endpoints:**
   - `POST /topup` and `/vendors/:id/wallet/topup` add balance without any payment.
   - `/vendors/register` gives every email ₦10 free credit, and re-registering returns the existing account to anyone who knows the email.
3. **A BMONI API key is written in `README.md`,** which is in the git history and on GitHub if the repo is public. Rotate it.
4. Delivery is a fixed stub (₦2,000 everywhere).
5. Money is stored as decimals and the wallet charges are in dollars (`$0.05`) while the UI shows naira.
6. A low balance only writes a log line; no email is sent.
7. Customer emails are made up (`<phone>@wa.vendormind.app`) for BMONI sign-up.

---

## 11. What Venddly is missing that VendorMind has (worth bringing over)
Ranked by value to a merchant, highest first:

1. **AI briefing generator + "Ask the advisor".** Venddly already has the table and the Home slot; it only needs the daily job (backend) and a Q&A box. Biggest visible "AI" win.
2. **Insights page.** VendorMind's service is complete and uses only orders and products data that Venddly also has. Revenue vs previous period, awaiting payment, abandoned checkouts, low stock, best day, top products, signals, recommendations, ask-a-question.
3. **Semantic product search (embeddings)** plus the catalog-readiness gate and the "AI-indexed" count. The agent finds "something sweet for a birthday" even when no product name matches.
4. **Store documents / FAQ knowledge base.** Merchants paste their policies (returns, delivery days, opening hours) and the AI answers from them. Neither app has a UI for this yet; VendorMind has the backend.
5. **LLM personal-chat classifier** as a second opinion on Venddly's keyword rules (fewer wrong replies to friends and family).
6. **WhatsApp display name** saved as the customer name.
7. **Phone pairing-code linking**, if Venddly does not already offer it.
8. **Per-customer flood limit** (10 messages a minute).
9. **Orders CSV export.**
10. **Live demo chat on the landing page** (a real LLM answering product questions, with strict limits and no customer data).
11. **Installable PWA.**
12. **About, Help (searchable FAQ), Privacy, Terms and Blog pages.** Privacy and Terms are needed before launch anyway.
13. **Agent persona with a live greeting preview** (name and tone picker).
14. **Ops dashboard** (queues, active chats, low-credit stores) for the founder.

Founder decision 2026-12-08: **BMONI is not being taken; Venddly stays on Paystack.** The closest Paystack equivalent of "pay without leaving the chat" is the per-customer Dedicated Virtual Account already coded in `packages/payments` behind `FEATURE_BANK_TRANSFER_DVA` (off until Paystack and the lawyer approve).

Other decisions, not straight ports:
- ~~**BMONI in-chat wallet payments** (pay inside WhatsApp from a stablecoin wallet with a personal bank account per customer). This is a big product and regulatory choice against Venddly's Paystack and settlement design.~~ Not taken.
- **Per-message wallet billing with overdraft.** Venddly moved to plans plus credits.

Items 1, 2, 3, 4, 5, 6, 8 and 14 need backend work (Antigravity's area) and go in `api_requests.md`. Items 9 to 13 are web-only and can go in with the design port.

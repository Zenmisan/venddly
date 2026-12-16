# Venddly

> AI sales assistant for WhatsApp businesses in Nigeria. Chat. Sell. Grow.

Live app: https://venddly.web.app · Product demo: https://venddly.web.app/demo

---

## What it does

Small businesses in Nigeria sell on WhatsApp, but one person cannot answer every message on time, so buyers wait and then buy elsewhere. Venddly connects a business's existing WhatsApp number to **Zinc**, an AI sales assistant:

- **Answers enquiries in seconds**, in Nigerian English and Pidgin, using the store's real catalog, stock and delivery fees (it never invents prices).
- **Recommends products** by searching the catalog (semantic search with a keyword fallback).
- **Understands voice notes**, transcribed with Whisper.
- **Takes the order**: cart, total with delivery, and a secure Paystack payment link inside the chat. Sales money goes straight to the merchant's bank through Paystack split payments.
- **Stays honest and safe**: it tells buyers they are talking to an AI, buyers can type HUMAN to reach the owner or STOP to pause it, it hands discounts and complaints to the owner, it protects personal chats, and it enforces rules for regulated product categories.
- **Merchant web app**: onboarding, WhatsApp link by QR code or pairing code, catalog, inbox with one-tap takeover, orders, customers, insights, AI settings (store brief, tone, rules, hours), payouts and plans.

## How to run

Requirements: [Bun](https://bun.sh) 1.3+, PostgreSQL (Neon works), Redis. Payments, AI and WhatsApp need their own keys (see `.env.example`).

```bash
bun install
cp .env.example .env          # fill in DATABASE_URL, REDIS_URL, GROQ_API_KEY, Paystack keys, etc.
bun run db:generate && bun run db:push && bun run db:seed
bun run dev                   # API (Fastify)
bun run dev:workers           # AI agent, reservations and billing workers
bun run dev:web               # web app (Vite) against the live API
```

Try the web app with no backend or keys (built-in sample data):

```bash
cd apps/web && VITE_API_MODE=mock bun run dev
```

Tests: `bun test` in `apps/web` (189 tests), `packages/*` and `apps/api`.

## Built during the sprint (Mon Dec 14 to Wed Dec 16, 2026)

Venddly existed before the sprint (first commit 2026-12-07). Added during the sprint:

- Regulated product categories: searchable, grouped category picker; required documents and seller declarations per category; NAFDAC and NCC licence proofs; admin proof review; categories stay closed until legally cleared; in-state-only delivery for livestock.
- AI safety: first-message AI disclosure, HUMAN hand-off and STOP/START for buyers, age checks for 18+ products.
- Store brief page: the merchant's greeting, "about the store" and buyer Q&A that the AI uses, with a live preview of the buyer's first message.
- Store renaming in Settings, 14-day Pro trial, credits that expire after 12 months, 5% platform fee in plans.
- Legal pack (terms, privacy, data processing, payments, acceptable use) revised after three rounds of lawyer review and shown in the app.

## Tech stack

React 19 + Vite + Tailwind v4 (web) · Fastify 5 (API) · PostgreSQL + Prisma · Redis + BullMQ (workers) · Baileys (WhatsApp) · Groq (GPT-OSS models and Whisper), with Gemini 2.5 Flash and Claude as fallbacks · Paystack · Bun.

## AI tools we used to build it

- **Claude Code** (Anthropic): web app, legal pages, category rules research, reviews and tests.
- **Antigravity** (Google): backend API, workers, database and AI engine.

Inside the product, the AI runs on Groq (GPT-OSS), with Gemini and Claude as fallbacks, and Whisper for voice notes.

## Team (Luminars)

- Akin-David Ireyemi: full-stack developer
- Akanji Olayinka: QA tester

## Repository structure

```text
apps/      api (Fastify) · web (React) · workers (BullMQ) · fleet (WhatsApp transport)
packages/  db (Prisma) · shared (Zod schemas, types) · ai-engine (LLM router, agent, state machine) · payments (Paystack)
docs/      product brief, category rules, legal pack, demo video script
```

## License

Proprietary. All rights reserved.

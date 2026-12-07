# Venddly (Private Monorepo)

> Proprietary AI WhatsApp Sales & Commerce Platform for African Merchants.
> **Status**: Repository prepared and ready for Phase 1 build. No feature code has been written yet.

---

## Monorepo Structure

```text
vendly/
├── apps/
│   ├── api/            # Fastify v5 REST (/api/v1/*), WebSocket/SSE broker, Neon Auth proxy & RBAC
│   ├── fleet/          # MessagingTransport (Baileys v7 -> Go whatsmeow -> Meta Cloud API / Telegram)
│   ├── workers/        # BullMQ background workers (AI Agent, Stock Reservations, Billing/Expiry, Alerts)
│   ├── web/            # Dark-first + Light React/Vite Marketing + Merchant App + Buyer Tracking/Storefront
│   └── mobile/         # React Native + Expo iOS/Android Companion App (Phase 5)
├── packages/
│   ├── db/             # Prisma schema (UUIDv7), migrations, tenant-scoped helpers, consent & credit ledgers
│   ├── shared/         # Zod schemas, shared API types, microcopy dictionary
│   ├── ai-engine/      # LLM provider router, two-step greeting state machine, commerce tools, guardrails
│   └── payments/       # Paystack Split Payments, Subaccounts, Subscriptions, Refunds, DVA (feature-flagged)
├── infra/
│   └── docker/         # Optional local Postgres/Redis compose configs
├── docs/               # Unified Master Blueprint + UI/UX Plan + Legal Pack reference docs
└── .agents/            # Ralph's Method tracks index and track directories
```

---

## Core Documentation

Read these before writing any code:
- **[docs/EXECUTION_PLAN.md](docs/EXECUTION_PLAN.md)** - Multi-agent build phases and strict file-ownership matrix (Antigravity vs. Claude).
- **[docs/VENDDLY_MASTER_BRIEF.md](docs/VENDDLY_MASTER_BRIEF.md)** - Complete engineering, product, UX, pricing, and legal blueprint.
- **[docs/reference/](docs/reference/)** - Full Venddly UI/UX Plan (33 pages) and Venddly Legal Pack Drafts (19 pages).
- **[.agents/tracks.md](.agents/tracks.md)** - Ralph's Method active and completed build tracks.
- **[CLAUDE.md](CLAUDE.md)** - Workspace rules for Claude and Antigravity.

---

## License

Proprietary & Confidential. All rights reserved by Venddly.

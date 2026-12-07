# Spec: Phase 2B Milestone 1 - Web App Foundations (`apps/web`)

- **Owner**: `Claude`
- **Branch**: `main`
- **Locked Paths**: `apps/web/**`, `.agents/tracks/phase2b_web_foundation_20261206/**`

## Problem Statement
Venddly's merchant web app (`apps/web`) is the control room for merchants and, until the Expo app ships, also their phone app. Before building the ~50 P0 screens from the `Venddly Design` Figma file, the app needs a solid base: build tooling, theme tokens for dark and light mode, the navigation shell, a typed client for `docs/API_CONTRACT.md`, and reusable components. The backend (`apps/api`, Track 2A) is being built in parallel, so the web app must run against a mock adapter until the real API is up.

## Requirements
1. **Scaffold**: Vite 8 + React 19 + TypeScript (strict, extends `tsconfig.base.json`) + Tailwind CSS v4 (`@tailwindcss/vite`), React Router, TanStack Query, Lucide icons. Workspace package `@venddly/web`, importing `@venddly/shared`.
2. **Theme**: CSS variables for dark (default) and light mode, driven by `@venddly/shared` tokens and mapped into Tailwind v4 `@theme`. Theme toggle persisted per device (try/catch around storage). Inter font. Body text at least 14 px on phones, tap targets at least 44 px.
3. **App shell** (UI/UX Plan, "Navigation and full screen list"):
   - Desktop sidebar: Home, Inbox (handoff badge), Orders, Catalog, Customers, Money, Insights, Settings, Guide.
   - Phone bottom tabs: Home, Inbox, Orders, Catalog, More (Customers, Money, Insights, Settings, Guide).
   - Persistent status strip: WhatsApp connected or not, AI live or paused, credits/usage. Disconnected WhatsApp is red and impossible to miss.
4. **Routing**: placeholder routes for every P0 area, public pages, account pages, onboarding (11 steps), buyer tracking page (`/t/:trackingToken`, no login, outside the merchant shell).
5. **API layer**: one typed `apiClient` (cookies via `credentials: 'include'`, `X-Store-Id`, standard error shape, cursor pagination) with a swappable mock adapter (`VITE_API_MODE=mock|live`) returning contract-shaped data, so screens work before Track 2A ships.
6. **Base components**: Button (primary, secondary, ghost, danger), IconButton, Badge (Paid, Pending, Handoff, AI live, AI paused, Low stock, Out of stock), Card, Banner, Skeleton, EmptyState. Exact visuals to be aligned to Figma in Milestone 2.
7. **Copy rules**: no raw emojis in UI chrome, no em-dashes in copy, all user-facing strings in one module so Pidgin can be added later.

## Out of Scope (later milestones)
- Pixel-exact screens from Figma (needs the Figma file link).
- Neon Auth wiring (Milestone 2, with sign-up/onboarding screens).
- Real WebSocket inbox (needs Track 2A broker).

## Acceptance Criteria
- `bun --cwd apps/web run typecheck` passes with 0 errors.
- `bun --cwd apps/web test` passes (API client, mock adapter, navigation config, status strip logic).
- `bun --cwd apps/web run build` (vite build) succeeds.
- App runs locally with the mock adapter: shell renders at phone (390 px) and desktop (1440 px) widths, theme toggle works.
- No files edited outside the Locked Paths (other than registering this track in `.agents/tracks.md`). No git commits or pushes.

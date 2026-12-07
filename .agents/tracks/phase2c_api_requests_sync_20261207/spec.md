# Spec: Phase 2C - Resolve Claude's 9 API Requests (`api_requests.md`)

- **Owner**: `Antigravity`
- **Branch**: `main`
- **Status**: `In Progress`
- **Locked Paths**: `packages/shared/**`, `packages/db/**`, `packages/payments/**`, `apps/api/**`, `docs/API_CONTRACT.md`

## Requirements
Resolve all 9 open items in `.agents/tracks/phase2b_web_foundation_20261206/api_requests.md` without modifying `apps/web/**` or prematurely changing `VENDDLY_COLORS` before Claude posts exact Figma hex values:
1. Export all response DTO types from `@venddly/shared`.
2. Add `GET /api/v1/billing/plans`.
3. Add `GET /api/v1/banks` and `POST /api/v1/stores/:storeId/payout-setup/resolve`.
4. Add `PATCH /api/v1/stores/:storeId/onboarding`.
5. Add typed `businessHoursSchema` and wire `PATCH /api/v1/stores/:storeId/hours`.
6. Add `notificationPreferencesSchema` + `GET`/`PATCH /api/v1/stores/:storeId/notification-preferences`.
7. Add `aiGuardrailsSchema` + `GET`/`PATCH /api/v1/stores/:storeId/guardrails`.
8. Add `aiOffReason: 'CREDITS' | 'NOT_LIVE' | 'MERCHANT_PAUSED' | null` to `status-strip`.
9. Document `WhatsAppStatus` (`DISCONNECTED | PAIRING | CONNECTED | LOGGED_OUT`) in `@venddly/shared` and `docs/API_CONTRACT.md`.

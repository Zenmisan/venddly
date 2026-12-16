# Plan

1. [x] Add `buyerFirstMessage(storeName, greeting)` to settingsModel, mirroring ai-engine `buildDefaultPreGreeting` and `buildAiDisclosure`, with a test.
2. [x] Export `TaughtRules` from AiPages under the title "Questions buyers ask".
3. [x] Add `StoreBriefPage`: greeting, about, Q&A and preview. Greeting saves through PATCH /greeting, sending the current chat-mode fields back unchanged. About saves through PATCH /profile.
4. [x] Add the route `ai/brief` and links from the AI hub (phone row and desktop row) and the Guide.
5. [x] File api_requests #47 to #50.
6. [x] Verify: `bunx tsc --noEmit -p apps/web`, `bun test` (apps/web), `bun run build`, and a manual check on the mock server (port 5199).

Done 2026-12-16 (web). Verified: tsc clean, 189 tests, build OK, checked manually on the mock server. Backend #47 to #50 are open with Antigravity. Until #47 lands, a store with no saved greeting still gets the old default message on WhatsApp, even though the preview shows the new one.

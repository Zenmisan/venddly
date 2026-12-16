# Store brief and branded greeting (2026-12-16)

## Problem
A tester's feedback on a live chat with the ZTS store: the first message read "This is ZTS's automated AI assistant ... Reply 1 for the shop, 2 for personal", and the product list arrived as a broken markdown table. The suggestion: greet like the shop ("Welcome to Bukky Cakes, what would you like to get?").

The founder also asked for a way for merchants to give the AI context about their store, such as a questionnaire.

## Findings (code as of e1ed17a)
- A custom greeting already exists (`customGreeting`, PATCH /greeting) and is sent before the AI disclosure. It is hidden under AI settings > Chat mode, and ZTS had none, so the stiff default ran.
- The AI prompt already reads the store description (`store.description`), but no web screen can edit it.
- Merchant Q&A already exists as AI rules (topic plus instruction), on the Personality page as "What the AI has learned".
- The system prompt has no WhatsApp formatting rule, so the model sends markdown tables.
- The prompt says to "ALWAYS follow" merchant rules, so merchant text could override platform rules (policies, safety).

## Decisions
- The AI disclosure stays. The lawyer required it and it is not negotiable. Branding goes in front of it, not in place of it.
- The brief uses structured fields, not one free-text "personality prompt": greeting, about the store, tone, and Q&A pairs. Each field has a length cap, and platform rules always win.

## Requirements
Web (Claude, apps/web):
1. New page `/app/ai/brief`, "Store brief", with:
   - greeting line (customGreeting, 5 to 500 characters);
   - about the store (description, up to 1000 characters);
   - questions buyers ask (AI rules);
   - a live preview of the buyer's first WhatsApp message, including the disclosure.
2. Links to it from the AI settings hub (phone and desktop) and the Guide.

Backend (Antigravity, filed as api_requests #47 to #50):
- #47: branded default greeting; reword the "1 or 2" question.
- #48: WhatsApp formatting rule plus a table-stripping safety net.
- #49: merchant text below platform rules.
- #50: business hours in the prompt.

## Acceptance
- The owner can write a greeting and an "about" text, add and remove Q&A, see the preview, and save.
- Typecheck, tests and the build pass. Checked manually on the mock server.
- No emojis or em-dashes in the copy.

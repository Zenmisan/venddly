# Venddly admin area: screens

Route `/admin` in apps/web (`pages/admin/AdminPages.tsx`). Staff only: the API decides (ADMIN_EMAILS / ADMIN_USER_IDS). Each screen is built once its endpoint exists (api_requests #42). Every write records who did it and why.

| # | Screen | Why we need it (source) | Status |
| --- | --- | --- | --- |
| 1 | Proof review | Approve or reject NAFDAC numbers and licences (AUP 6, Category Rules) | Live on web, API done (#40) |
| 2 | Stores | Suspend, pause AI, change risk stage, notes (Terms 11, AUP 7, Payments 9a) | Needs #42.1 |
| 3 | Products | Take down a listing that breaks the AUP, with a reason (AUP 6 and 7) | Needs #42.2 |
| 4 | Reports and complaints | Buyer complaints and misuse reports sent to Venddly; forward to the store (Buyer notice, Payments 12, AUP 5) | Needs #42.3 |
| 5 | Disputes, refunds and recovery | Chargebacks, Venddly direct refunds, itemised recovery notices and the 14-day dispute window (Payments 6 to 8) | Needs #42.4 |
| 6 | Billing | Refund or extend credits and plans when we stop a service or close an account without cause (Credits 5 and 7) | Needs #42.5 |
| 7 | Data protection | Rights requests with the 30-day clock, breach log (Privacy 8 and 9, DPO note) | Needs #42.6 |
| 8 | Audit log | Read-only record of admin actions | Needs #42.7 |

Order suggested: 2, 3, 4 first (needed to enforce the rules at launch), then 5, 7, 6, 8.

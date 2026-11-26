# Codex implementation roadmap

Build in the following milestones. Each milestone must leave the codebase runnable and include its tests and documentation.

## Milestone 0 — Repository and environment foundation

Deliver:
- Project skeleton and `public/` web root
- Composer configuration and autoloading
- Environment loader and `.env.example`
- Routing, error handling, logging and health endpoint
- PDO database connection and migration runner
- Initial schema and lookup seeds
- README setup guide

Acceptance: app boots locally, DB connection works, migrations apply on clean DB and re-run safely, health check reveals no secrets.

## Milestone 1 — Authentication, staff and permissions

Deliver:
- Login/logout/current user
- Secure session handling, CSRF and login throttling
- Users, roles and permission assignment
- CLI create-admin command with password prompt
- Audit log foundation

Acceptance: default roles work; unauthorized direct API access is denied; no hardcoded admin password exists.

## Milestone 2 — Customers and booking core

Deliver:
- Customer CRUD/search and duplicate suggestions
- Booking register/search/filter/pagination
- Six booking types and dynamic New Booking form
- Server-side validation and draft support
- Annual concurrency-safe Booking ID generation
- Booking details, edit and status transitions

Acceptance: all six booking types save/retrieve; Booking ID unique under concurrent requests; hidden form data is not silently deleted.

## Milestone 3 — Charges, payments and expenses

Deliver:
- Package/itemized pricing modes
- Charge line editor and total calculation service
- Multiple receipt/refund ledger
- Expense tracking
- Booking financial summary and audit

Acceptance: pricing, balance, refunds, overpayments and reconciliation tests pass. Supplier costs are never included in customer total.

## Milestone 4 — Built-in calendar and follow-ups

Deliver:
- Month/week/day/agenda views
- Calendar event CRUD and booking/follow-up links
- Automatic pickup, hotel, activity, payment-due (explicit due date) and follow-up event generation
- Reminder rules, in-app notification center and snooze/complete
- CLI reminder worker and cron documentation

Acceptance: no duplicate linked events; worker idempotent; stale worker status visible; no Google Calendar API dependency.

## Milestone 5 — WhatsApp and email communication

Deliver:
- Template manager and token catalogue
- Editable WhatsApp preview + encoded Click-to-Chat action
- Email preview + SMTP send
- Communication history with truthful statuses
- Consent / opt-out fields and controls

Acceptance: WhatsApp opening never marks message sent; SMTP success/failure is captured; templates render safely.

## Milestone 6 — Travel operations

Deliver:
- Vehicle and driver catalogues
- Vehicle/driver assignments with date overlap checks
- Hotel and room type catalogue
- Multiple hotel allocations
- Package and activity catalogues
- Day-wise itinerary editor with reorder

Acceptance: assignment conflicts are caught; multi-hotel itinerary and activity links work; internal cost/notes remain restricted.

## Milestone 7 — Documents and reports

Deliver:
- Quotation, booking confirmation, itinerary, payment receipt and driver trip sheet PDFs
- Reports for bookings, collections, outstanding, expenses and profitability
- Dashboard charts and date filters

Acceptance: PDFs reconcile with saved records, customer-facing docs do not expose private data, reports reconcile to ledgers.

## Milestone 8 — Hardening and release

Deliver:
- Full permission/security review
- Performance and index review
- Backup/restore runbook and tested restore
- Production setup, HTTPS, cron and SMTP verification
- User acceptance checklist and release notes

Acceptance: critical tests pass, no known high/critical security defect, owner sign-off received.

## Execution guidance for Codex

Do not generate all milestones in one response. Work one milestone at a time. At the start of each milestone, list the files planned and acceptance criteria. At the end, run tests, state what passed/failed and provide exact commands. Continue automatically to the next milestone only when the current milestone acceptance criteria pass, unless the owner requests a pause or a blocker genuinely requires a decision.

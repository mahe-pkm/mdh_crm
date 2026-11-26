# Local phase rules

Read PROJECT-STATE.md, CURRENT-TASK.md and AGENT-RELAY.md first. Use SPECIFICATION-INDEX.md to locate original requirements. Record decisions in the root DECISIONS.md. Preserve source/ byte for byte. Follow the owner-approved scope and approval checkpoints over the general milestone guidance below.

# AGENTS.md — Munnar Dreams Holidays project rules

These rules apply to every Codex agent and sub-agent working in this repository.

## 1. Product context

Build an internal operations application for **Munnar Dreams Holidays**, a travel agency / taxi and tour operator serving Munnar and wider Kerala. The application manages inquiries, customer profiles, bookings, quotations, payments, vehicles, drivers, hotels, itineraries, follow-ups, internal calendar reminders and customer communications.

## 2. Approved technical direction

- PHP 8.2+ backend; MySQL 8.0+ database.
- HTML, CSS and vanilla JavaScript frontend. Bootstrap 5 is acceptable for responsive components.
- Use PDO with prepared statements. The browser must never connect directly to MySQL.
- Use a lightweight modular MVC/service/repository architecture. Keep domain calculations in PHP services, not only in JavaScript.
- Use Composer for PHP dependencies. Recommended: PHPMailer for SMTP email, Dompdf for PDF generation, PHPUnit for tests.
- Use Chart.js for dashboard charts if needed. Keep JS dependencies minimal and locally served in production.
- Default timezone: `Asia/Kolkata`; default currency: INR (`₹`).
- No Google Calendar API in the first release. Build the internal calendar.
- WhatsApp messages use Click-to-Chat with prefilled content and a human Send action. Do not claim delivery or automate WhatsApp via unsupported methods.

## 3. Source-of-truth documents

Read these before implementation:

1. `docs/00_HANDOFF_INDEX.md`
2. `docs/01_PRODUCT_REQUIREMENTS.md`
3. `docs/02_BOOKING_FORM_SPEC.md`
4. `docs/03_WORKFLOWS_AND_BUSINESS_RULES.md`
5. `docs/04_SYSTEM_ARCHITECTURE.md`
6. `docs/05_DATABASE_DESIGN.md`
7. `docs/06_API_CONTRACT.md` and `artifacts/openapi.yaml`
8. `docs/07_UI_UX_SPEC.md`
9. `docs/08_CALENDAR_AND_REMINDERS.md`
10. `docs/09_WHATSAPP_EMAIL_COMMUNICATIONS.md`
11. `docs/10_SECURITY_AND_PRIVACY.md`
12. `docs/11_TEST_PLAN_AND_ACCEPTANCE.md`
13. `docs/12_DEPLOYMENT_BACKUP_AND_OPERATIONS.md`
14. `docs/14_IMPLEMENTATION_ROADMAP.md`
15. `docs/15_DECISIONS_ASSUMPTIONS_OPEN_ITEMS.md`

If two documents appear inconsistent, preserve the explicit approved decisions in `docs/15_DECISIONS_ASSUMPTIONS_OPEN_ITEMS.md` and report the discrepancy. Do not silently invent business policies.

## 4. Engineering rules

- Keep `public/` as the only web-accessible document root. Store uploads and generated private documents outside it.
- Use transactions for booking creation/update, charges, payments, assignments and related calendar events.
- Generate booking numbers with a database-backed annual sequence row locked with `SELECT ... FOR UPDATE`; do not generate IDs by `MAX()` without a lock.
- Use database migrations; never rely on a developer manually editing production tables.
- Validate on the server even when the UI performs client-side validation.
- Use CSRF protection on state-changing browser requests, session cookie hardening, output escaping, role/permission checks and rate limiting for login.
- Enforce permissions in backend routes/services, not just by hiding buttons.
- Store monetary values as `DECIMAL`, never floating point. Use integer paise only if a consistent strategy is documented; the supplied schema uses `DECIMAL(12,2)`.
- Treat `booking_charges` as customer-facing billed line items and `booking_expenses` as internal supplier/operational costs. Never mix them.
- Derive balance from the payment ledger: receipts minus refunds. A single `advance_amount` field must not be the source of truth.
- Never double-count an all-inclusive package and its included cab/hotel components. Follow pricing rules in the business-rules document.
- Do not hard-delete business records. Use statuses, cancellation and reversal records; log material changes.
- Every booking, payment, calendar event and customer communication must be traceable to an ID and audit trail.
- Do not display internal staff notes, supplier cost or margin on customer-facing PDFs/messages.
- Escape all customer-provided content before rendering HTML or generating HTML emails/PDFs.
- Keep secrets in `.env` or the hosting secret manager. Commit only `.env.example`.
- Add tests for every calculation, workflow transition, permission boundary and schedule conflict.

## 5. Communication rules

- WhatsApp Click-to-Chat link format must URL-encode the message and use a normalized phone number. If the country calling code is unknown, prompt staff to confirm it rather than guessing.
- Clicking/opening a WhatsApp link has status `opened` or `initiated`, never `sent` or `delivered`.
- Email is sent via configured SMTP. Store recipient, subject, template snapshot, timestamp and provider/error result. Do not log SMTP credentials.
- Scheduled reminders must be processed by a documented PHP CLI worker/cron job. Provide a visible pending/failed state if the worker is not configured.
- No unsolicited customer notification should be sent without the applicable customer consent and staff/system configuration.

## 6. Delivery discipline

- Implement milestone by milestone as defined in `docs/14_IMPLEMENTATION_ROADMAP.md`.
- Before coding a milestone, list files to create/change and acceptance criteria.
- After coding, run migrations, automated tests, static checks available in the project and a manual smoke test. Report commands and outcomes honestly.
- Keep README and `docs/` updated when behavior or configuration changes.
- Do not claim the application is production-ready until security, backup restore, role tests and deployment checks pass.
- Use synthetic test customers only. Never put real guest data into fixtures or screenshots.
- When requirements are genuinely ambiguous, record the assumption in `docs/15_DECISIONS_ASSUMPTIONS_OPEN_ITEMS.md` and choose a safe configurable default rather than blocking unnecessarily.

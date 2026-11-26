# Copy this prompt into Codex

You are building the **Munnar Dreams Holidays (MDH) Booking, CRM & Travel Operations System**.

First read `AGENTS.md`, then read every document in `docs/` in the order shown by `docs/00_HANDOFF_INDEX.md`. Treat those files as the agreed product and technical specification. The legacy Apps Script is in `source/google-apps-script/MDH_Booking_Database.gs`; inspect it as a migration reference, not as code to deploy.

## Goal

Build the complete custom web application using PHP 8.2+, MySQL 8.0+, HTML/CSS and vanilla JavaScript. Use PDO, Composer, a lightweight modular MVC/services/repositories structure, Bootstrap 5 where useful, PHPMailer for SMTP and Dompdf for PDFs. Keep `public/` as the only web root.

## Approved scope and non-negotiables

- One responsive application for MDH staff: dashboard, customer CRM, booking register, six dynamic booking types, pricing, payment/refund ledger, expenses, internal calendar/reminders, follow-ups, WhatsApp templates/Click-to-Chat, email templates/SMTP, vehicle/driver management, hotels, packages, activities, day-wise itineraries, PDFs, reports, users/roles, audit and settings.
- Booking types: Cab Only, Hotel Only, Tour Package, Full Kerala Package, Activity / Experience, Custom Package.
- Booking ID: `MDH-YYYY-0001`, generated with a transaction and annual sequence row lock.
- Built-in calendar only. Do **not** use Google Calendar API in Phase 1.
- WhatsApp Click-to-Chat only in Phase 1. Prefill message, open WhatsApp from a user click, staff reviews and presses Send. Never mark a WhatsApp message sent/delivered simply because the link opened.
- Email preview and direct SMTP send; log actual SMTP success/failure.
- INR default; Asia/Kolkata timezone.
- Keep customer charges separate from internal expenses. Support package or itemized price model without double counting. Derive balance from multiple receipts minus refunds.
- Never hardcode real company contact data, credentials or an admin password.
- Preserve internal notes, supplier cost and profit from customer-facing documents and messages.

## How to execute

Do not try to dump the whole application in one unreviewed code generation pass. Implement the milestones in `docs/14_IMPLEMENTATION_ROADMAP.md` in order. Begin with Milestone 0 only.

For each milestone:
1. Summarize the requirements and acceptance criteria you will implement.
2. List planned files and database changes.
3. Implement the milestone end-to-end with working UI/API/database behavior.
4. Add automated tests, including security/permission tests where relevant.
5. Run migrations and tests. Do not claim success without showing the commands and results.
6. Update README and docs.
7. Report any blockers, assumptions or failures precisely.
8. Move to the next milestone only when the current milestone acceptance criteria pass.

## First task

Start by inspecting the current workspace. If it is empty, scaffold the project structure described in `docs/04_SYSTEM_ARCHITECTURE.md`. Implement **Milestone 0 — Repository and environment foundation** only. Create the initial migration runner, apply the SQL from `database/migrations/001_initial_schema.sql`, apply reference seeds, implement a health endpoint, create `.env.example`, Composer setup and a local setup guide. Do not implement booking features until the foundation is running and tested.

# MDH CRM — Phase 01G Backend Readiness Assessment

**Scope:** Reconciled the Phase 01G prototype (`prototype/assets/*.js`) against `001_initial_schema.sql`, `001_reference_data.sql`, `openapi.yaml`, `docs/02–15`, and `DECISIONS.md`.

## 1. Data-Model Gaps & Schema Additions Needed for Phase 02+
1. **Booking IDs & Sequences:** Prototype uses `DEMO-001` / `DEMO-<uuid>` string IDs; MySQL uses `BIGINT UNSIGNED AUTO_INCREMENT` + `bookings.booking_code` (`MDH-YYYY-0001` via `booking_sequences` locked with `SELECT ... FOR UPDATE`).
2. **Money Precision:** Prototype mixes decimal rupees and integer paise; MySQL uses `DECIMAL(12,2)` (and `DECIMAL(10,2)` for `extra_km_rate`, `quantity`). Backend must parse/serialize exact decimal strings without IEEE-754 floats.
3. **Missing Schema Tables in `001_initial_schema.sql`:**
   - **Hotel Seasonal Rate Cards & Versions:** `hotel_room_types` has only `default_supplier_rate`; needs `hotel_rate_cards` / `hotel_rate_versions` + `hotel_rate_supplements` to support Phase 01F-B1.
   - **Package Templates & Sightseeing Master:** `packages` has flat headers only; needs `package_days`, `package_stops`, `package_versions`, and `places` (71 sightseeing records).
   - **Supplier Expense Settlements:** `booking_expenses` exists, but `expense_settlements` (and `is_payable_obligation` / `estimate_amount` snapshot) is missing to support Phase 01F-C.
   - **Vehicle `supplier_cost`:** `booking_vehicle_assignments` has `km_allowance` and `extra_km_rate`, but no `supplier_cost` column.
4. **Payment Ledger & Opening Balances:** `booking_payments` (`receipt`/`refund`, `reversal_of_payment_id`, `idempotency_key`) has no undated opening-balance flag for legacy migration.
5. **Transport Master Mismatches:** `vehicles` uses `make_model` and `is_ac` (no `name` or `supplier_id`); `drivers` has no `preferred_vehicle_id`.
6. **OpenAPI Contract Gaps:** `openapi.yaml` currently covers only auth, dashboard summary, customers, bookings, payments, calendar events/reminders, and communications; master CRUD, charges, expenses, settlements, documents, reports, users, and settings endpoints must be added.

## 2. Core Backend Engineering Requirements
- **Transactions & Concurrency:** Wrap multi-table booking/payment/allocation writes in PDO transactions; enforce `lock_version` (`409 Conflict`) and `idempotency_keys`; allocate `MDH-YYYY-0001` via `SELECT ... FOR UPDATE`.
- **Auth, CSRF & RBAC:** `MDHSESSID` (`HttpOnly`, `SameSite=Lax`/`Strict`, `Secure`), login rate limiting (`429`), per-request CSRF tokens, and server-side RBAC enforcement for all 34 seeded `permissions` (especially `costs.view`, `bookings.internal_notes.view`, `payments.refund`, `assignments.override`, `reports.financial.view`, `users.manage`, `settings.manage`).
- **Dompdf & PHPMailer:** Render PDFs from authorized DB projections into private storage outside webroot; send SMTP email via `.env` / `is_secret` settings with `communication_logs` audit trail.
- **CLI Reminder Worker & Migration Runner:** Cron-invoked PHP worker polling `calendar_reminders` / `notification_jobs` with row locking; `schema_migrations` ledger runner for clean and repeated migrations.
- **Legacy Import:** Staged import mapping `mdh-demo-v1` / 24-column Sheet into normalized MySQL tables without fabricating receipt dates.

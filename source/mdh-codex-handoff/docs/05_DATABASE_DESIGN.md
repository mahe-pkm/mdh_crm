# Database design

The executable reference schema is `database/migrations/001_initial_schema.sql`. This document explains its boundaries and invariants.

## 1. Main entities

| Table | Responsibility |
|---|---|
| `users`, `roles`, `permissions`, `role_permissions` | Staff accounts and authorization |
| `customers` | Reusable guest/customer profiles |
| `bookings` | Booking header, booking type, dates, status and guest counts |
| `booking_sequences` | Concurrency-safe annual booking number sequence |
| `booking_charges` | Customer-facing quote/invoice line items |
| `booking_payments` | Multiple receipts and refunds per booking |
| `booking_expenses` | Internal cost records kept separate from selling price |
| `vehicles`, `drivers`, `booking_vehicle_assignments` | Fleet and trip allocations |
| `hotels`, `hotel_room_types`, `booking_hotel_allocations` | Property catalogue and multi-hotel booking allocations |
| `packages`, `activities`, `booking_activities` | Reusable package/activity catalogue and selected experiences |
| `booking_itinerary_days`, `booking_itinerary_stops` | Multi-day route plan |
| `follow_ups` | Inquiry/booking follow-up tasks |
| `calendar_events`, `calendar_reminders`, `app_notifications` | Built-in calendar and internal reminders |
| `notification_jobs` | Scheduled email/system jobs processed by worker |
| `message_templates`, `communication_logs` | WhatsApp/email templates and communication audit |
| `booking_documents` | Metadata for private PDFs and attachments |
| `lookup_options` | Editable statuses/categories/options |
| `settings` | Non-secret application preferences |
| `activity_logs` | Important user actions and business audit history |

## 2. Important modeling choices

### Booking header versus service details

`bookings` is the header. Details such as multiple hotels, vehicle assignments, activities, itinerary stops, charges, expenses and payments live in separate child tables. Do not flatten the complete package into a single wide row.

### Charges versus expenses

- `booking_charges` = what MDH bills the customer.
- `booking_expenses` = what MDH pays or expects to pay suppliers/operations.

These two ledgers must never be conflated. Profit is derived by subtracting expenses from customer charges after discount/tax handling.

### Payment ledger

Use separate `receipt` and `refund` records. Net paid and balance are calculated from the ledger. Do not treat a single advance field as the canonical record.

### Booking status

Status is stored on the booking, but every transition is recorded in `activity_logs`. Use a lookup table for status options so the owner can add options in future.

### Flexible lookup data

Vehicle categories, room categories, booking sources, payment methods, booking types, event types, meal plans and statuses are stored as lookup options or reference catalogues. Avoid hard-coding business options in JavaScript only.

### Calendar links

Events may be linked to a booking and/or follow-up. A booking can have many events and reminders. Store generated event IDs in the application database only; no Google Calendar external IDs are needed in Phase 1.

## 3. Relationship overview

```text
Customer 1 ─── N Bookings
User 1 ─── N Bookings (consultant)
Booking 1 ─── N Charges
Booking 1 ─── N Payments
Booking 1 ─── N Expenses
Booking 1 ─── N Vehicle Assignments ─── 1 Vehicle / 1 Driver
Booking 1 ─── N Hotel Allocations ─── 1 Hotel / optional Room Type
Booking 1 ─── N Itinerary Days ─── N Itinerary Stops
Booking 1 ─── N Activities
Booking 1 ─── N Follow-ups
Booking 1 ─── N Calendar Events ─── N Calendar Reminders
Booking 1 ─── N Communication Logs
Booking 1 ─── N Documents
```

## 4. Indexing expectations

At minimum index:
- `bookings.booking_code` unique
- `bookings.customer_id`, `booking_status`, `booking_type`, `pickup_date`, `drop_date`, `assigned_consultant_id`
- `customers.normalized_mobile`, `customers.email`, `customers.name`
- `booking_payments.booking_id`, `payment_date`
- `booking_expenses.booking_id`, `expense_date`
- vehicle/driver assignment date ranges and foreign keys
- hotel allocation check-in/out and booking ID
- `calendar_events.starts_at`, `assigned_user_id`, `booking_id`
- `calendar_reminders.reminder_at`, `status`, `user_id`
- `notification_jobs.status`, `scheduled_at`

## 5. Data retention

Do not hard-delete bookings, customers with transaction history, payments, refunds, expenses or audit logs. Use inactive flags or cancellation statuses. Retention and privacy deletion policy must be confirmed by the owner before production.

## 6. Migration note

The original Google Sheet stores 24 columns per booking; it is a flat legacy record. The new schema is relational. See `docs/13_LEGACY_SHEET_MIGRATION.md` before import. Never assume a legacy Room Price + Cab Price represents all new itemized pricing components.

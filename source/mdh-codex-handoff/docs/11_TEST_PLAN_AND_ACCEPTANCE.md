# Test plan and acceptance criteria

## 1. Test layers

- Unit tests: pricing, payment balance, booking number generation, date calculations, template merge, state transitions.
- Feature/integration tests: API endpoints, database transactions, auth, permissions, reminder worker and SMTP adapter.
- UI/manual tests: responsive layout, form sections, validation, calendar operations, previews and document generation.
- Operational tests: migration, cron execution, backup/restore and deployment.

Use synthetic fixtures only.

## 2. Critical functional acceptance

### Authentication and roles
- Staff can log in and log out.
- Inactive users cannot log in.
- Each default role sees and can execute only permitted actions.
- Direct API calls are blocked even if a user manipulates frontend requests.

### Customer and booking
- Create customer and detect likely duplicate mobile/email.
- Create all six booking types.
- Booking code is unique and follows `MDH-YYYY-0001` sequence.
- Two concurrent create requests do not receive the same code.
- Search by booking ID, name and mobile.
- Update saved booking without changing booking ID.
- Save incomplete draft and later complete it.
- Booking type changes do not silently delete hidden-section data.

### Pricing and payments
- Itemized booking total equals line items minus discount plus configured tax.
- Package mode does not double-count included cab/hotel components.
- Supplier expenses do not affect customer total.
- Multiple partial receipts produce correct net paid and balance.
- Refunds reduce net paid and increase outstanding/credit correctly.
- Overpayment displays credit; no negative balance is silently hidden.
- Repeated request with same idempotency token does not post duplicate payment.

### Operations
- Multiple hotel allocations can be added to one booking.
- Multiple vehicle/driver assignments can be added.
- Overlapping assignments trigger conflict warning and require authorized override with reason.
- Inactive vehicles/drivers cannot be assigned without allowed override.
- Multi-day itinerary supports adding, editing and reordering days/stops.
- Supplier costs and internal notes are not visible in customer PDF/message.

### Calendar and reminders
- Booking pickup/hotel/follow-up events are generated once, not duplicated.
- Changing source dates updates linked events.
- Cancelled booking soft-cancels future related events.
- Reminder worker creates one notification per target per reminder.
- Retry does not create duplicates.
- Overdue reminders remain visible until handled.
- UI displays worker heartbeat/stale state.
- No Google Calendar network/API dependency exists in Phase 1.

### WhatsApp and email
- Template tokens merge correctly and URL is encoded.
- WhatsApp action opens Click-to-Chat; status is not falsely marked sent.
- Missing/ambiguous country code is surfaced to user.
- Email preview can be edited before sending.
- SMTP success is logged as sent; failure is logged as failed with safe error.
- Customer opt-out / disabled contact prevents disallowed outreach.

### Documents and reports
- Quotation and confirmation use correct booking values.
- Receipt refers to a single payment entry.
- Driver sheet includes only operational details.
- Reports reconcile with bookings, charges, payments and expenses.

## 3. Manual smoke test scenarios

1. Create a Cab Only booking for a synthetic customer, assign a Sedan and driver, add two partial payments, create a pickup event and WhatsApp pickup reminder.
2. Create Hotel Only with two room types or multiple room allocations and verify check-in/out calendar events.
3. Create Full Kerala Package with multiple destinations, three hotel allocations, two vehicle assignments, four itinerary days and package charge.
4. Add an extra charge and a supplier expense; confirm selling total and estimated profit differ correctly.
5. Move follow-up date and verify event updates without duplication.
6. Preview an email, send through test SMTP, and verify communication history.
7. Open a WhatsApp link and confirm status is `opened`/`prepared`, not sent.
8. Log in as Consultant and confirm Accounts-only refund/report data is protected.
9. Cancel booking and add refund; verify original payment remains in history.
10. Run a database backup and restore into a non-production test database.

## 4. Release gate

Do not label the system production-ready until all critical acceptance items pass, no high/critical security issue remains, a verified backup restore is completed, and business owner signs off on financial calculations and message wording.

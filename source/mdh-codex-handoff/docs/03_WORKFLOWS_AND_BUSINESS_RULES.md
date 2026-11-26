# Workflows and business rules

## 1. Inquiry-to-trip lifecycle

1. New inquiry is entered or captured from a source.
2. Customer is matched or created.
3. Booking/inquiry is created with status `inquiry`.
4. Consultant builds package/itinerary and customer-facing charges.
5. Quotation is generated and status becomes `quotation_sent`.
6. Follow-up date is scheduled; negotiation notes are recorded.
7. Customer accepts; status becomes `confirmed`.
8. Each amount received is entered as a payment receipt. If a payment is received, status may become `advance_paid`.
9. Vehicle, driver, hotel and activities are allocated.
10. Booking events and staff reminders are generated in the internal calendar.
11. Before departure, staff checks itinerary, balance, hotel and driver confirmations.
12. On departure, status becomes `on_trip`.
13. After return/drop, status becomes `completed`.
14. Thank-you and review request may be prepared/sent; communication log records the action.

A booking may move from `quotation_sent` back to `negotiation` or `follow_up_required`. Cancelled and lost states require reason. All state changes are audit-logged.

## 2. Booking number generation

Format: `MDH-YYYY-0001`, year based on system business timezone `Asia/Kolkata`.

Use a `booking_sequences` row keyed by year. In a database transaction, lock the year row with `SELECT ... FOR UPDATE`, increment, and return the padded ID. This must remain unique if two staff save bookings simultaneously.

## 3. Pricing model

### Customer charges

`booking_charges` are the only source of customer-facing billed amount. Each charge contains a charge category, description, quantity, unit price, line total and visibility/order metadata.

For an itemized booking, charges may be Cab, Hotel, Activity, Transfer, Package Add-on or Other.

For a package booking, create one primary Package charge for the agreed price. If there are extra paid services, add additional charge lines. Included components must not also be charged as separate lines.

### Total formula

`gross_charges = SUM(booking_charges.line_total)`

`total_amount = gross_charges - discount_amount + tax_amount`

All calculations use decimal values in PHP and `DECIMAL(12,2)` in MySQL. Validate nonnegative quantities/prices and prevent a negative total unless an explicit credit-note business process is added later.

### Internal costs and profit

`booking_expenses` are internal costs only: hotel supplier cost, cab/driver cost, fuel, toll, parking, activities, houseboat, guide, other. Do not add expenses to the customer bill.

`estimated/actual_profit = total_amount - SUM(booking_expenses.amount)`

Label reports clearly if costs are incomplete; do not present estimate as final profit.

## 4. Payment ledger

- Every collection is a payment record with kind `receipt`.
- Every refund is a separate record with kind `refund`; never erase the original receipt.
- Store date/time, amount, method (cash, UPI, bank transfer, card, other), transaction/reference number, notes and staff user.
- Net paid = sum(receipts) − sum(refunds).
- Balance = total booking amount − net paid.
- If balance is positive, amount is due. If negative, display a customer credit/overpayment; do not silently clamp it to zero.
- Multiple partial payments are supported.
- A receipt PDF should refer to a specific payment record, not merely the booking total.
- Payment corrections should be done by reversal/refund and new entry with audit history.

## 5. Vehicle and driver assignment

- One booking may have multiple assignments across different days or route legs.
- Assignment stores vehicle, driver, start and end datetime, pickup/drop notes, allowed km and extra km rate where relevant.
- Before saving assignment, check overlapping assignments for the same vehicle or driver. A conflict requires warning and manager override with reason; do not silently double-book.
- A vehicle marked inactive or under maintenance cannot be assigned without authorized override.
- Driver contact details can be included in customer messages only after staff confirms assignment.

## 6. Hotel allocation

- One booking may have multiple hotel allocations for different destinations/dates.
- Validate check-out is after check-in and room count is at least one.
- Room type and meal plan are selectable from a hotel-specific catalogue where available; allow a manual description for one-off properties.
- Hotel supplier cost is private. Customer selling price belongs in `booking_charges`.
- Availability is not assumed from the local system unless staff has entered a confirmed availability result; show allocation status such as requested, tentative, confirmed, cancelled.

## 7. Itinerary

- A booking may have any number of itinerary days and ordered stops.
- Day date is normally within the booking travel dates; allow staff override for transfer dates or extended stay.
- Customer-facing description and internal staff note must be separate.
- Reordering days/stops must preserve identity and update sort order in one transaction.
- Changing the itinerary after customer confirmation should create an audit entry and may prompt the staff to resend the updated itinerary.

## 8. Follow-ups

- Follow-up belongs to a booking/inquiry and an assigned staff member.
- Capture due date/time, note, status (open, completed, snoozed, cancelled), completion note and completed by.
- Creating or updating a follow-up should create/update its calendar event.
- Overdue follow-ups appear prominently on dashboard/calendar.

## 9. Cancellation and lost bookings

- Cancellation requires reason, date, staff user and optional refund entries.
- Cancellation does not automatically refund money. Refund is a separate payment record.
- Lost booking requires a reason such as budget, date change, competitor, no response, unavailable service or other; keep editable options.
- Cancelled/lost records remain searchable and reportable.

## 10. Search and duplicate handling

Search bookings by booking ID, customer name, mobile/WhatsApp number, email, dates, status and assigned consultant. Search customers by normalized phone, email and name. Use pagination and safe parameterized filters.

When a mobile number appears to match an existing customer, show a possible duplicate warning and allow staff to open that record. Do not merge automatically.

## 11. Dashboard calculations

At minimum:
- Total bookings
- New inquiries
- Confirmed bookings
- Upcoming pickups / departures
- Today's follow-ups
- Upcoming hotel check-ins
- Total booked value
- Payments received (net of refunds)
- Outstanding balance
- Cancelled bookings
- Monthly booking and collection trends
- Estimated/actual profit only where expense data is sufficient

Define date boundaries in Asia/Kolkata and exclude cancelled/lost bookings from metrics only where the metric label/rule explicitly says so.

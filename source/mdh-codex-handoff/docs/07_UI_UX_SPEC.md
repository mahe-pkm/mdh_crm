# UI and UX specification

## 1. Visual direction

Use a clean, professional travel-operations interface. It should feel like a modern business CRM, not a public tourism website.

Suggested starting palette based on the existing MDH sheet style:
- Primary deep green: `#174D37`
- Pale green surface: `#DDEBE2`
- Warm form input surface: `#FFF8DC`
- Neutral page backgrounds: white / light grey
- Text: high-contrast charcoal

Use semantic colors sparingly for statuses (success, warning, danger, info). Do not rely on color alone; include labels/icons and accessible contrast.

## 2. Main navigation

- Dashboard
- Bookings
- Customers
- Calendar
- Follow-ups
- Payments & Accounts
- Vehicles
- Drivers
- Hotels
- Packages
- Activities / Experiences
- Itineraries
- Reports
- Message Templates
- Staff & Permissions
- Settings

Navigation visibility must respect permissions. A user without permission must also be blocked from the related API.

## 3. Dashboard

Top KPI cards:
- Total bookings
- New inquiries
- Confirmed bookings
- Upcoming departures
- Total booking value
- Net collections
- Outstanding balance

Main content:
- Today's schedule / pickups
- Overdue and upcoming follow-ups
- Upcoming hotel check-ins/check-outs
- Payment dues
- Recent bookings
- Monthly booking/collection charts

Dashboard dates use Asia/Kolkata. Filters should include today, week, month and custom range.

## 4. Booking register

Provide a searchable, filterable, paginated grid. Suggested columns:
- Booking ID
- Customer
- Phone
- Booking type
- Travel start/end
- Pax
- Total amount
- Net paid
- Balance
- Consultant
- Status
- Actions

Filters: status, type, travel date range, booking date range, source, consultant, payment due. Provide quick actions subject to permissions: open, edit, add payment, generate quotation, WhatsApp, email.

## 5. Booking form

Follow `docs/02_BOOKING_FORM_SPEC.md`. Recommended sections:
1. Customer
2. Booking type / passengers
3. Travel details
4. Services (cab, hotels, activities)
5. Itinerary
6. Charges / payments
7. Status / follow-up
8. Reminders / communications
9. Notes / documents

Show booking code, saved/draft state and last updated timestamp in the form header. Unsaved changes should trigger a warning when leaving. Use inline errors and save progress feedback.

## 6. Customer profile

Tabs or panels:
- Overview and contact
- Bookings and trip history
- Payments and receipts
- Communications
- Notes / preferences

Display previous bookings from the same customer when a phone number is matched. Restrict internal financial data by permission.

## 7. Built-in calendar

Views: Month, Week, Day and Agenda. Filters by event type, booking status and assigned staff. Click an event to open its booking/follow-up. Drag-and-drop rescheduling may be implemented after the basic create/edit flow is stable; all changes must call the API and be audit-logged.

## 8. Communication UI

Within booking detail:
- WhatsApp template selector
- Editable message preview
- WhatsApp action button
- Email template selector
- Editable subject/body preview
- Send email button
- Communication history with accurate statuses

The WhatsApp button must clearly communicate that WhatsApp opens and the user must press Send there. Avoid wording such as “Message delivered” unless a verified provider API is added in a later approved phase.

## 9. Forms and accessibility

- Use labels associated with inputs; avoid placeholder-only labels.
- Support keyboard navigation and visible focus states.
- Use date/time controls appropriate to the user's locale.
- Use proper validation messages, not only red borders.
- Keep critical actions away from accidental destructive clicks.
- Confirm cancellation, refund, and destructive draft-removal actions.
- Ensure the interface remains usable on a 1366×768 desktop and mobile screens.

## 10. Empty and error states

Every module needs:
- No records yet / no search results
- Loading state
- Permission denied
- Network/API error with retry
- Validation failure
- Conflict state (e.g. vehicle or driver already assigned)
- Saved successfully confirmation

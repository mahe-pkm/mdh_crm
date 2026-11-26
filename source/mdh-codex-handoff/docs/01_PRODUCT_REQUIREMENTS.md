# Product requirements — MDH Booking, CRM & Travel Operations

## 1. Product vision

Create a reliable, easy-to-use internal web application for Munnar Dreams Holidays (MDH) to manage the complete journey from customer inquiry to quotation, confirmed booking, travel operations, payment settlement and post-trip review request.

The current Google Sheets + Apps Script workflow is the initial functional baseline. The new application expands it into a relational MySQL system that supports multiple service components and multiple payments per booking.

## 2. Goals

1. Replace the Google Sheets entry/register workflow with a secure PHP/MySQL web application.
2. Preserve the existing booking capture essentials and Booking ID convention.
3. Support six different booking types through one dynamic booking form.
4. Maintain reusable customer, hotel, vehicle, driver, package and activity records.
5. Track customer-facing charges separately from internal expenses and supplier costs.
6. Track multiple receipts and refunds with an auditable payment ledger.
7. Provide a built-in calendar for pickup, hotel, payment, follow-up and staff task events.
8. Provide in-app reminders and configurable staff notifications.
9. Prepare WhatsApp messages using Click-to-Chat; provide editable email templates and SMTP sending.
10. Generate customer-facing quotations, booking confirmations, itineraries, receipts and internal trip sheets.
11. Provide dashboard and reports for bookings, revenue, collections, outstanding amounts and profit.
12. Support multiple staff users with role-based access and audit logs.

## 3. Users and roles

- **Owner / Administrator:** full system access, configuration, staff and reports.
- **Manager:** oversee bookings, operations, staff assignments and reports; restricted settings access.
- **Travel Consultant / Booking Staff:** customers, inquiries, quotations and bookings; own or permitted team records.
- **Accounts Staff:** payments, refunds, expenses, receipts and financial reports; no unrestricted user administration.
- **Operations Staff:** calendar, drivers, vehicles, hotels, itinerary and trip sheets.
- **Read-only / Auditor:** view allowed records and reports, no mutation.

Permissions must be configurable using roles and permissions. Do not assume every staff member may see margins, supplier costs or all customer records.

## 4. Main modules

### Core modules
- Authentication, users, roles and permissions
- Dashboard
- Customer CRM
- Inquiry and booking management
- Booking search/register
- Booking charge lines and payment ledger
- Calendar, reminders and follow-ups
- WhatsApp templates / Click-to-Chat
- Email templates / SMTP sending
- Audit and activity log

### Travel operations
- Vehicle category and fleet management
- Driver management
- Vehicle and driver assignment with conflict prevention
- Hotel/property and room type management
- Multiple hotel allocations per booking
- Package catalogue
- Activity / experience catalogue
- Multi-day itinerary builder
- Booking expenses and supplier payments

### Documents and reporting
- Quotation PDF
- Booking confirmation PDF
- Customer itinerary PDF
- Payment receipt PDF
- Invoice / tax document (tax rules configurable; do not assume GST registration details)
- Driver trip sheet
- Booking, collection, outstanding, cancellation and profitability reports

## 5. Booking types

The New Booking form supports exactly these initial booking types:

1. `cab_only`
2. `hotel_only`
3. `tour_package`
4. `full_kerala_package`
5. `activity_experience`
6. `custom_package`

One customer may have many bookings. One booking may have multiple hotels, vehicles, driver assignments, activities, itinerary days, charges, expenses and payments.

## 6. Business context and defaults

- Business display name: Munnar Dreams Holidays.
- Service focus: Munnar / Anachal area and Kerala travel arrangements.
- Default currency: INR (`₹`).
- Default timezone: `Asia/Kolkata`.
- Booking number format: `MDH-YYYY-0001`.
- Initial vehicle categories: Sedan, Ertiga, Innova, Innova Crysta, Tempo Traveller. Make categories editable in settings.
- Initial room categories: Budget, Standard, Deluxe, Premium, Luxury, 5 Star. Keep editable.
- Initial package duration options: 3 Nights / 4 Days, 4 Nights / 5 Days, 5 Nights / 6 Days, 6 Nights / 7 Days, 7 Nights / 8 Days, Custom Package. Keep editable.
- Booking status workflow should include inquiry, quotation, follow-up, confirmed, advance paid, on trip, completed, cancelled and lost. Preserve legacy values through a documented mapping.

## 7. Non-goals for first release

- Google Calendar API synchronization.
- Automated WhatsApp Business Platform sending or message delivery receipts.
- Public customer booking portal.
- Driver mobile app / driver login (can be later phase).
- Supplier / hotel portal.
- GPS live tracking.
- Online payment gateway.
- AI itinerary generation.
- Multi-branch / multi-company tenancy.

Design the data model so these can be added later without building them now.

## 8. Non-functional requirements

- Responsive on desktop, tablet and mobile; prioritize staff desktop use but ensure mobile layouts work.
- Secure authenticated access; protect personal and booking information.
- Fast common list and search operations with pagination and indexes.
- Reliable monetary calculations with decimal arithmetic.
- Transactional integrity for bookings and payments.
- Clear errors, success feedback, empty states and auditability.
- Maintainable code and documented setup, migrations and deployment.
- Automated tests for critical calculations and permissions.

# Decisions, assumptions and open items

## 1. Approved decisions

| Topic | Decision |
|---|---|
| Application | Build a custom MDH web application from the existing Sheets workflow |
| Frontend | HTML + CSS + JavaScript; vanilla JS preferred |
| Backend | PHP |
| Database | MySQL |
| Browser-to-database | Not allowed; all DB access through PHP APIs |
| Booking form | Approved modular New Booking Form blueprint with 11 sections |
| Booking types | Cab Only, Hotel Only, Tour Package, Full Kerala Package, Activity / Experience, Custom Package |
| Calendar | Build an internal MDH calendar first |
| Google Calendar | Defer Google Calendar API integration |
| WhatsApp | Prefilled Click-to-Chat templates; user reviews and presses Send |
| Email | Prefilled templates, preview, direct SMTP sending |
| Reminder scope | Internal calendar-linked reminders, follow-ups, pickup, hotel and payment events |
| Booking ID | `MDH-YYYY-0001` |

## 2. Safe technical defaults

These are implementation defaults, not final business policies:
- PHP 8.2+ and MySQL 8.0+.
- Use Composer, PDO, PHPMailer and Dompdf.
- Use a simple modular PHP architecture; no React requirement.
- INR and Asia/Kolkata defaults.
- Store UTC timestamps if the implementation consistently converts to Asia/Kolkata for display and date-boundary operations.
- Staff reminders go to in-app notification center; worker uses cron.
- Email preview before sending by default.
- No automated WhatsApp sending in Phase 1.

## 3. Items to make configurable rather than hard-coded

- Company postal address, official phone/WhatsApp numbers, email and website
- Logo and document branding
- Default message templates and review URL
- GST/tax registration and tax rules
- Vehicle capacities and price rules
- Room categories, meal plans, hotel/property data
- Package durations, booking sources and status options
- Staff role assignments and approval permissions
- Reminder offsets and reminder recipients
- SMTP configuration
- Backup retention schedule and RPO/RTO

## 4. Decisions still required before production

1. Exact company contact details and logo files for PDFs.
2. Whether all consultants can view all bookings or only assigned/team bookings.
3. Which roles can approve discounts, refunds and supplier cost changes.
4. Whether tax/GST should be calculated, and the business's applicable registered details/rates.
5. The official WhatsApp phone format/default country calling code and whether customers may provide a separate WhatsApp number.
6. SMTP provider/account and authorized sender email.
7. Whether automatic customer emails are permitted for selected reminders or all external messaging should remain staff-approved.
8. Data retention, privacy notice and deletion policy.
9. Existing Sheet export format and confirmation that Advance Amount is always an actual received payment.
10. Hosting provider, domain/subdomain, expected number of staff and backup destination.

Codex should build configuration screens/placeholders for these values and use safe defaults. It should not invent the values.

## 5. Explicit exclusions unless separately approved

- Google Calendar API
- WhatsApp Business Platform API
- Automated WhatsApp sending
- Public customer portal
- Driver portal/mobile app
- GPS tracking
- Payment gateway
- Supplier portals

## 6. Source limitations

The legacy source contains a flat 24-column record and does not include full multi-hotel, multiple-payment, expense, itinerary, staff roles, calendar or communication history. Those new features are approved project extensions, not facts contained in the legacy file. Migration must preserve what exists and flag missing information.

# MDH CRM — Phase 01G Consolidated Owner Decisions

The following business, policy, and operational decisions remain open in `docs/15_DECISIONS_ASSUMPTIONS_OPEN_ITEMS.md` and Phases 01D–01F-D and should be confirmed before or alongside Phase 02+ backend implementation:

| # | Domain | Unresolved Owner Decision | Impacted Modules |
|---|---|---|---|
| 1 | **Company & Branding** | Confirm official company postal address, phone/WhatsApp numbers, email, website, review URL, and approved logo/theme colors for customer PDFs (and whether to align the cyan/lime preview theme to `#174d37`). | Settings, Branded Preview, Document Centre, Templates |
| 2 | **Sightseeing Copy (`itinerary-places.js`)** | Review `mun-mat-5` (Mattupetty Dam carrying Kundala Lake's description), duplicate `"Jeep Safari"` labels, and unreviewed source descriptions before customer-facing publication. | Itineraries, Packages, Branded Preview |
| 3 | **Document Scope & Numbering** | Approve official document numbering format, retention rules, and whether vouchers/statements are required beyond the 5 preview types. | Document Centre, Phase 08 |
| 4 | **Tax / GST & Commercial Terms** | Confirm whether GST applies, applicable GST rates/registration details, quotation validity period, cancellation fee rules, and customer-facing inclusions/exclusions wording. | Pricing, Quotations, Document Centre, Reports |
| 5 | **Financial Approvals & Legacy Reconciliation** | Define which roles approve discounts, refunds, reversals, and supplier cost/expense changes; confirm legacy Sheet export format and undated opening-balance reconciliation rules. | Payments & Accounts, Reports, Phase 05 |
| 6 | **Accounting Recognition** | Confirm booking-date vs transaction-date financial reporting basis and revenue/expense recognition rules. | Reports, Phase 05 |
| 7 | **RBAC & Visibility Scope** | Decide whether consultants see all bookings or only assigned/team bookings; confirm supplier cost (`costs.view`) visibility across roles. | Bookings, Customers, Reports, Phase 03 |
| 8 | **Transport & Fleet Policy** | Confirm vehicle tariffs, included km, extra km rates, driver allowances, interstate permits, conflict turnaround buffers, and conflict override authority. | Vehicles, Drivers, Booking Editor, Phase 07 |
| 9 | **Hotel & Catalogue Operations** | Define authenticated B2B rate-sheet import provenance/approval workflow and occupancy/child-bed pricing rules beyond explicit counts. | Hotels, Booking Editor, Phase 07 |
| 10 | **Communications & Consent** | Confirm default WhatsApp country code, separate WhatsApp number policy, SMTP provider/sender, opt-out wording, and whether any reminders can send automatically without manual staff approval. | Message Templates, Phase 08 |
| 11 | **Calendar & Escalation** | Confirm default reminder offsets, staff routing, escalation deadlines, and notification channels. | Calendar, Follow-ups, Phase 06 |
| 12 | **Privacy, Retention & Hosting** | Confirm data retention/deletion policy, hosting provider, domain/subdomain, expected staff count, and backup RPO/RTO targets. | Security, Operations, Phase 09 |

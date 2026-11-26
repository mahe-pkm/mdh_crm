# Phase 01G frontend route inventory

The 17 views below are local navigation states under `/prototype/`. The audit should check desktop and mobile menus, active state, focus, Escape, source links, back/return context and unsaved-change guards. New booking is a global action.

| View | Key paths to audit |
| --- | --- |
| Dashboard | Summary, recent bookings, upcoming departures, operations shortcuts |
| Bookings | Register filters/paging/CSV, detail, new/edit/draft/review, customer and itinerary links |
| Customers | Search, explicit and legacy identity, profile, booking and balance links |
| Calendar | Month/week/day/agenda, filters, date boundary, source booking and return |
| Follow-ups | Search and staff filter, queue states, history, confirmations and due date |
| Payments & Accounts | Select booking, opening and receipts, expense and supplier settlement, history |
| Vehicles | Master lifecycle, availability and assignment entry |
| Drivers | Driver lifecycle, licence state, privacy and assignment conflicts |
| Hotels | Properties, rates and history, archive, booking estimate decision |
| Packages | Templates, versions, historical and applied snapshots |
| Activities / Experiences | Master lifecycle, booking activity and cancelled/hidden allocation handling |
| Itineraries | Existing itinerary list and builder, catalogue filters, stop order and branded preview |
| Reports | Booking and transaction basis, filters, totals, CSV |
| Message Templates | Eight source templates, session edits, recipient checks and draft fields |
| Staff & Permissions | Staff references and scrollable seed matrix |
| Settings | Session organization values and sample reset with catalogue preservation |
| Document Centre | Five preview types, eligibility, receipt choice, Escape and local A4 print |

Audit the six booking categories independently: Cab Only, Hotel Only, Tour Package, Full Kerala Package, Activity / Experience, Custom Package. Include shared editor panels, charge-line and manual prices, allocation applicability and reachable empty, draft and error states.

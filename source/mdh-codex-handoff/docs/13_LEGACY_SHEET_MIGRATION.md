# Legacy Google Sheets / Apps Script migration guide

## 1. Source included

`source/google-apps-script/MDH_Booking_Database.gs` is the exact Apps Script source recovered from the conversation. It is a 396-line source file. It creates/uses these sheets:
- Customer Entry
- Booking Register
- Dashboard
- Settings

The existing form stores 24 values in `Customer Entry!B3:B26` and the register uses 24 columns `A:X`.

## 2. Legacy field mapping

| Legacy column | Legacy header | New target |
|---|---|---|
| A | Booking ID | `bookings.booking_code` |
| B | Customer Name | `customers.name` |
| C | Mobile Number | `customers.mobile_raw` and normalized mobile |
| D | Email Address | `customers.email` |
| E | Adults / Pax | `bookings.adult_count` |
| F | No. of Kids | `bookings.child_count` |
| G | Kids Age | `bookings.child_ages_json` (parse safely; retain original if uncertain) |
| H | Package / Duration | `bookings.package_label` and/or `packages` relation if matched |
| I | Room Category | hotel allocation category or retained legacy note |
| J | Hotel Name | `booking_hotel_allocations` if property can be matched; otherwise preserve legacy name as a manual allocation |
| K | Room Price | create customer charge only after confirming whether it is customer selling price; do not map to supplier cost |
| L | Cab Category | vehicle category lookup and/or cab charge description |
| M | Cab Price | customer charge line after confirming it is a selling price |
| N | Pickup Date | `bookings.pickup_at` date component |
| O | Pickup Time | `bookings.pickup_at` time component |
| P | Pickup Place | `bookings.pickup_location` |
| Q | Drop Date | `bookings.drop_at` date component |
| R | Drop Time | `bookings.drop_at` time component |
| S | Drop Place | `bookings.drop_location` |
| T | Total Cost | reconciliation field only; compare to newly calculated charges |
| U | Advance Amount | create a legacy payment receipt if known to be a received amount; otherwise preserve for review |
| V | Balance Amount | reconciliation field only; rederive from imported charges and payments |
| W | Booking Status | map to new status using table below |
| X | Special Needs | `bookings.special_requests` |

## 3. Legacy status mapping

| Legacy status | New status |
|---|---|
| Pending | inquiry or follow_up_required (manual review if unclear) |
| Confirmed | confirmed |
| Advance Paid | advance_paid |
| Completed | completed |
| Cancelled | cancelled |

Do not guess between inquiry and follow_up_required where the legacy value is simply Pending. Preserve original status in an import note or source metadata.

## 4. Import rules

- Export the register as CSV/Excel from Google Sheets. Preserve the source file unchanged.
- Do not import header row as a booking.
- Preserve Booking IDs exactly; validate pattern and duplicates.
- Normalize mobile numbers carefully; never invent a country calling code.
- Parse dates using the actual spreadsheet locale/timezone. If ambiguous, flag the row for manual review rather than swapping day/month.
- Treat blank and zero values distinctly where meaningful.
- Import legacy `Total Cost` and `Balance Amount` as reconciliation values, not authoritative formulas.
- Import `Advance Amount` as a payment only if the business confirms it is money actually received.
- Avoid creating duplicate customer records; match by normalized phone/email and provide a reconciliation report.
- Record source row number and import batch ID for traceability.

## 5. Reconciliation report

For every row compare:
- Source Booking ID versus imported Booking ID
- Source customer name/mobile
- Source Total Cost versus new total
- Source Advance Amount versus new net paid
- Source Balance Amount versus new balance
- Source status versus mapped status

List skipped rows, invalid dates, duplicate IDs, invalid phones, unmatched properties/vehicles and financial differences. Require owner/manager approval before final cutover.

## 6. Important limitations of legacy schema

The old sheet holds one hotel name, one room price, one cab category and one cab price per booking. The new relational schema supports multiple hotels, service line items and assignments. A legacy row cannot reliably reveal multi-hotel details, supplier cost, separate child ages, driver assignment or actual payment history unless those details exist elsewhere. Do not fabricate missing values.

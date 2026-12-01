# MDH CRM — Phase 01G Content, Grammar & Terminology Audit

Audited `prototype/index.html` and all 11 JS modules under `prototype/assets/`.

## 1. High-Priority Content & Template Fixes (`P2`)
1. **Unpopulated Template Variables (`documents.js:243-272`, `document-reference.js:85-86`):** `driver_details_whatsapp` declares `{{driver_name}}` and `{{driver_phone}}`, but `values()` never populates either key.
2. **Contradictory Validity Claim (`document-reference.js:127-141`):** `quotation_email` states `"subject to the stated validity and availability"`, contradicting `documents.js:171` (`"no validity period or availability guarantee has been approved"`).
3. **Inaccurate Payment/Scope Labels (`document-reference.js:5-24`):** `booking_confirmation_whatsapp` labels `net_paid` as `"Advance Paid"` and `total_amount` as `"Total Package"` regardless of booking type or full payment; `pickup_reminder_whatsapp` labels `{{drop_location}}` as `"Destination:"`.
4. **Branded Itinerary Greeting (`package-catalog.js:582`):** Uses `"hola! Guest"` and all-caps `"YOUR TRAVEL PLAN"`.
5. **Sightseeing Source Editorial Copy (`itinerary-places.js:40-43`):** `mun-mat-5` (`Mattupetty Dam & Boating`) carries `mun-mat-9` (`Kundala Lake`)'s description verbatim (flagged for owner editorial approval).

## 2. Pluralization, Casing & Grammar (`P3`)
- **Pluralization bugs:** `"1 adults, 1 children"` (`advanced-editor.js:1548-1554`, `package-catalog.js:582`), `"1 booking(s)"` / `"1 room(s)"` / `"1 participant(s)"` (`crm-register.js`, `advanced-editor.js`), `"1 nights"` (`hotel-catalog.js:1033, 1137`), `"1 days"` / `"1 stops"` (`package-catalog.js:321, 344`), `"1 events"` aria-label & `"1 matching tasks"` (`operations-calendar.js:484, 576`), `"1 matching records"` (`finance.js:517`).
- **Grammar & Jargon:** `"Recorded paid"` (missing noun, `documents.js:196`), `"Mark a payable"` (`finance.js:408`), `"ordered check-in"` / `"explicit obligation"` / `"unchecked window"` (spec jargon).
- **Capitalization:** Lowercase row/block headings (`"hotel allocations"`, `"vehicle legs"`, `"hotel allocation 1"`) and raw lowercase enum values (`requested`, `active`, `receipt`, `whatsapp`, `post_trip`).
- **Mixed US/UK Spelling:** UK `catalogue`/`cancelled`/`travelling`/`Licence`/`Document Centre` mixed with US `authorization`/`customized`/`recognized`. Standardize on UK/Indian English.
- **Terminology Harmonization:** Standardize `"Booking reference"`, `"Passengers"` / `"Guests"` (replace `"Kids"` with `"Children"`), `"Booking value"` / `"Total amount"`, `"Net paid"` / `"Amount paid"`, `"Balance due"` / `"Outstanding"`, and `"Follow-up required"` (hyphenated).
- **Repetitive Demo Labels:** Keep the top workspace banner and document watermark; clean up redundant `"Demo"`/`"Fictional"`/`"Synthetic"` prefixes inside individual input labels and buttons.

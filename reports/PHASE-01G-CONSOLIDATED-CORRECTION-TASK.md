# Phase 01G Consolidated Correction Task (for Codex)

- **Workspace:** `C:\Users\rough\Documents\Codex\MDH-CRM`
- **Target Agent:** **Codex** (High reasoning effort)
- **Prerequisite:** Owner approval of `reports/PHASE-01G-MASTER-QA-REPORT.md`
- **Scope:** Frontend prototype polish & consistency (`prototype/assets/*.js`, `prototype/assets/*.css`) before Phase 02 PHP/MySQL implementation. Do **not** modify `source/`, `compose.yaml`, or database schemas.

---

## Essential Acceptance Corrections (P2)

1. **Communication Templates & Variables (`MDH-01G-01`, `MDH-01G-02`):**
   - In `prototype/assets/documents.js` (`values()`), populate `driver_name` / `driver_phone` from the active confirmed cab leg when driver sharing is enabled (or remove/guard unpopulated variables).
   - In `prototype/assets/document-reference.js`, remove the unapproved validity claim from `quotation_email` (aligning with `documents.js:171`), and rename `"Advance Paid"` → `"Amount paid"` and `"Total Package"` → `"Total amount"` in `booking_confirmation_whatsapp`.
2. **Booking Editor Ergonomics (`MDH-01G-03`):**
   - Add a sticky bottom action bar (`Save booking`, `Save draft`, `Review`, `Cancel`) and section quick-jump anchors (or collapsible sections) so staff do not have to scroll `4,352px` to save.
   - Constrain narrow numeric fields (`Child age`, `Cab charge`) and align multi-line label baselines.
3. **Mobile Calendar Touch Targets (`MDH-01G-04`):**
   - At `<= 420px`, ensure Month-grid day buttons meet `>= 44px` width (e.g., horizontally scrollable 7-column grid with `min-width: 44px` cells, or default narrow mobile to Agenda/Day with a Month toggle).
4. **Module Subtitles, Filter Alignment & Reports Table (`MDH-01G-05`):**
   - Replace the copy-pasted `"Search and manage demo booking records."` subtitle on `Follow-ups` and `Payments & Accounts`.
   - Fix filter alignment on `Follow-ups` (`Staff/consultant`), `Calendar` (`Jump to date` / `Clear filters`), and `Itineraries` (`Status` row-2 full width).
   - Right-align currency columns with `tabular-nums` in `Bookings` and `Payments & Accounts`, and prevent mid-word wrapping (`Settlement / s`, `QA Consultan / t`) in `Reports` via horizontal table scroll + `white-space: nowrap` headers.
5. **Branded Itinerary Theme & Formatting (`MDH-01G-06`):**
   - Harmonize Branded Preview headings/dividers with MDH forest-green (`#174d37`) while preserving the 4 original MDH brand assets; replace `"hola!"` with `"Hello,"`; format ISO timestamps (`2026-11-29T09:00` → `29 Nov 2026, 09:00`); omit internal CRM pipeline statuses from customer-facing previews.

---

## Optional Polish Enhancements (P3 — Batch in Same Pass)

1. Add a shared `plural(n, singular, plural)` helper (`MDH-01G-08`) to fix `"1 adults, 1 children"`, `"1 booking(s)"`, `"1 nights"`, `"1 days"`, `"1 stops"`, `"1 events"`, etc.
2. Capitalize lowercase section/row headings and enum badges (`MDH-01G-09`), fix `"Recorded paid"` grammar (`MDH-01G-10`), and standardize UK/Indian English spelling.
3. Unify CRUD module header/CTA placement, disabled button styling (`opacity: 0.5; cursor: not-allowed`), status pills across modules, sidebar section dividers, side-by-side `Open`/`Details` buttons, and inline empty-state reset CTA (`MDH-01G-11` to `MDH-01G-15`).

---

## Verification Criteria

- Re-run all 8 Node logic suites (`307/307 PASS`), `tests/verify_sources.py` (`43/43 PASS`), and served-site Playwright regression across `320/360/768/1440px` (`0` overflow, `>= 44px` mobile touch targets, `0` console/network errors).

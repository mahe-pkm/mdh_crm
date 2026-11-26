# Next Implementation Task — Phase 01 UI Corrections & Booking Editor Completion

- **Target Workspace:** `C:\Users\rough\Documents\Codex\MDH-CRM`
- **Recommended Agent:** Codex
- **Recommended Model & Reasoning Effort:** Codex-class model, High reasoning effort
- **Prerequisite:** Owner review and approval of `reports/ANTIGRAVITY-PHASE01-QA-REPORT.md`
- **Scope:** Frontend prototype only (`prototype/index.html`, `prototype/assets/prototype.css`, `prototype/assets/prototype.js`). Do not modify `source/`, `compose.yaml`, or database schemas.

---

## Priority 1 — Fix Confirmed QA Defects (`MDH-QA-001` to `MDH-QA-008`)

1. **Booking ID Length (`MDH-QA-001`):** Replace `"DEMO-" + crypto.randomUUID()` with short sequential demo IDs (`DEMO-004`, `DEMO-005`, ...) so the Bookings table fits cleanly at `1440px` without pushing `Status` and `Action` off-screen.
2. **Hotel & Activity Date Visibility (`MDH-QA-002`):** Add a `tripStartDate(record)` helper (`record.start || record.checkin || record.activitydate?.slice(0, 10)`) and use it for Bookings `Travel start`, Dashboard `Upcoming travel`, and `Calendar` plotting.
3. **Category Confirmation Validation & Required Indicators (`MDH-QA-003`):**
   - Add visual `*` required markers on required field labels.
   - Enforce `docs/02_BOOKING_FORM_SPEC.md` §15 confirmation checks when saving a confirmed/advance-paid/on-trip/completed booking (e.g., `Hotel Only` requires hotel + check-in/out; `Cab Only` requires pickup/travel date + cab charge; `Activity` requires activity + event date/time).
4. **Form `<select>` Height & Caret Wrapping (`MDH-QA-004`):** Style `<select>` controls cleanly (e.g., `appearance: none` + inline SVG chevron + `padding-right: 2.25rem`) so `<select>` matches `<input>` height (`~38px`) and never wraps `▼` onto a second line.
5. **Dashboard KPIs & Bar Chart (`MDH-QA-005`):** Prevent currency wrapping in KPI tiles (`white-space: nowrap` and responsive 4+3 / `minmax(185px, 1fr)` grid); render each bar in `"Booking value by type"` with its own column wrapper, value label, and aligned category label.
6. **Semantic Status Pills, Icons & Header (`MDH-QA-006`):** Add distinct semantic badge styles for booking statuses; replace duplicate `♙` icons (`Customers` vs `Drivers`) with distinct inline SVG icons; remove the stray trailing middot in `"Demo workspace ·"`.
7. **Responsive Overflow & Touch Targets (`MDH-QA-007`):** Eliminate the `+0.4px` subpixel horizontal overflow on Bookings (`1366px`, `390px`) and Calendar (`390px`); enforce `min-height: 44px` on mobile interactive buttons (`.btnx`, `.calendar-list button`, `#nav-toggle`, calendar `‹`/`›`).
8. **WCAG AA Contrast (`MDH-QA-008`):** Darken `.muted` and `th` text color from `#66776d` / `#65776b` to `#526358` (or darker) so contrast on `#f4f6f4` / `#f6f8f6` exceeds `4.5:1`.

---

## Priority 2 — Complete Phase 01 Booking Editor & Linked Views (per `ROADMAP.md`)

1. **Booking Editor UX & Repeatable Sections (`docs/02_BOOKING_FORM_SPEC.md`):**
   - Add sticky section-jump tabs/stepper, header metadata (booking code, saved/draft badge), `"Same as Mobile"` WhatsApp helper, and sticky bottom action bar.
   - Add repeatable vehicle/driver legs, repeatable hotel allocations (with separate private supplier cost vs customer selling charge), repeatable activity lines, and a structured day-wise itinerary editor (add/remove/reorder days and stops, pending-itinerary toggle).
   - Add `Package` vs `Itemized` charge lines and multi-entry payment ledger (receipts/refunds).
2. **Register, Customers & Calendar (`docs/07_UI_UX_SPEC.md`):**
   - Add `Follow-up date` column on `Follow-ups` and full booking history list per customer on `Customers` (`MDH-QA-009`).
   - Add remaining Register filters (date range, source, consultant, payment due) and Calendar `Week`/`Day`/`Agenda` views + event detail panel.

---

## Acceptance Criteria

- Re-run `tests/browser_qa.py` and verify 0 console/network errors, 0 horizontal overflow across `360/390/768/1024/1366/1440px`, WCAG AA contrast `>= 4.5:1`, and all `MDH-QA-001`–`MDH-QA-009` defects resolved.
- Keep `source/` byte-identical (`tests/verify_sources.py` PASS).

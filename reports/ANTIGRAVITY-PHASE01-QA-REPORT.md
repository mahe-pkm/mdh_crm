# MDH CRM — Independent Phase 01 UI/UX, Responsive, and Functional QA Report

**Final QA Status:** `MDH_QA_CORRECTIONS_REQUIRED`  
**Audit Date:** 26 November 2026 (Asia/Kolkata)  
**Auditor:** Antigravity (Independent Read-Only QA)  
**Actual Workspace Path:** `C:\Users\rough\Documents\Codex\MDH-CRM`  
**Verified Local URL:** `http://127.0.0.1:8180/prototype/`  
**Browser / Engine:** Chromium (isolated browser context, synthetic data only)

---

## 1. Executive Summary

An independent, read-only UI/UX, responsive, accessibility, and functional audit was conducted against the running MDH CRM Phase 01 frontend prototype at `http://127.0.0.1:8180/prototype/`.

**What works well:**
- The application loads cleanly (`HTTP 200 OK`) with **0 console errors** and **0 failed network requests** across 50 requests.
- Core prototype workflows function reliably: all 6 booking categories (`Cab Only`, `Hotel Only`, `Tour Package`, `Full Kerala Package`, `Activity / Experience`, `Custom Package`) create, persist across reloads, and edit cleanly; draft saving and lifecycle completion work; category switching retains hidden service data with a clear notice; inline validation, unsaved-change prompts, search/filter/CSV export, integer-paise Due/Credit math, and `Settings -> Reset sample data` all passed.
- Mobile drawer open/close, backdrop click, `Escape` focus return, and narrow-viewport calendar list fallback (`<=520px`) work well.

**Why corrections are required (`MDH_QA_CORRECTIONS_REQUIRED`):**
- **P1 Table & Data Visibility Issues:** Newly created bookings receive 41-character `DEMO-<uuid>` IDs that push `Status` and `Action` columns off-screen at `1440px`; `Hotel Only` and `Activity / Experience` bookings show a blank `Travel start` in the register and are omitted from `Upcoming travel` and `Calendar`; category-specific confirmation rules (`docs/02_BOOKING_FORM_SPEC.md` §15) and required-field `*` markers are missing.
- **P2 Visual, Responsive & Accessibility Defects:** Native `<select>` controls render at double height (`54.8px`) with the `▼` caret wrapped onto a second line; KPI cards wrap mid-currency-value at `1440px` for 6+ digit totals; the Dashboard bar chart lacks aligned bar labels/scale; status pills lack semantic color differentiation; mobile touch targets (`32px`–`38px`) fall below 44px; `+0.4px` subpixel horizontal overflow occurs at `1366px` and `390px`; and `.muted` (`4.37:1`) / `th` (`4.47:1`) contrast falls slightly below WCAG 2.1 AA (`4.5:1`).

No application source code, Docker configuration, database schema/records, or Git state was modified during this audit.

---

## 2. Desktop Visual Findings (`1440x900` & `1366x768`)

- **Overall Appearance & Brand Palette:** Clean green-and-neutral CRM aesthetic (`#174D37` primary deep green, `#DDEBE2` pale green accents, `#FFFDF2` warm input surface) appropriate for an internal operations tool.
- **Header & Navigation:**
  - Sidebar navigation (`240px` fixed) is clear and legible, but `Customers` and `Drivers` share the identical `♙` Unicode icon, and `Dashboard` (`◫`) / `Reports` (`▥`) look nearly identical.
  - Top header right side renders `"Demo workspace ·"` with a stray trailing middot before the `+ New booking` button.
- **Dashboard:**
  - With initial sample data (`₹71,500.00`), the 7-column KPI strip fits on one line at `1440px`. With 6+ digit synthetic totals (`₹1,36,500.00`), KPI values wrap mid-number (`₹1,36,500.0` / `0`).
  - `"Booking value by type"` bar chart has no Y-axis scale or per-bar values, and its 6 category labels are rendered as a single middot-joined text line rather than aligned beneath each bar.
  - Missing dashboard panels from `docs/07_UI_UX_SPEC.md` §3 (`Today's schedule / pickups`, `Overdue and upcoming follow-ups`, `Upcoming hotel check-ins/check-outs`, `Payment dues`) are tracked under Missing Features (`FEATURE_GAP`).
- **Tables & Register:**
  - Initial `DEMO-001`–`DEMO-003` rows fit cleanly at `1440px`. Once a booking is created via the UI, `DEMO-<uuid>` widens the first column and forces horizontal scrolling even at `1440px`.
  - All status pills (`Inquiry`, `Advance paid`, `Confirmed`, `Draft`, `Cancelled`) share the same pale green `.pill` style, making status scanning slow for staff.
- **Booking Editor:**
  - All `<select>` controls (`Booking source`, `Booking type`, `Vehicle category`, `Pricing mode`, `Status`) render at `54.8px` height (vs `37.2px` for `<input>`) with `▼` wrapped onto a second line below the text.
  - Required fields (`Customer name`, `Mobile`, `Adults`, `Kids`, `Total`, `Paid`) have no visual `*` indicator.

---

## 3. Responsive Test Results

| Viewport | Dashboard | Bookings | Calendar | Booking Editor | Key Observations |
|---|---|---|---|---|---|
| **360×800** | PASS (`344.8px`) | PASS (`360px`) | PASS (`360px`) | PASS (`344.8px`) | Header (`62.8px`) fits cleanly; mobile drawer (`275px`), backdrop, and `Escape` focus return work; calendar switches to count badges + list below; `.calendar-list button` is `32px` tall (<44px). |
| **390×844** | PASS (`375.2px`) | FAIL (`390.4px`) | FAIL (`390.4px`) | PASS (`375.2px`) | `+0.4px` subpixel horizontal overflow on Bookings and Calendar; touch targets `32px`–`38px` (<44px). |
| **768×1024** | PASS (`752.8px`) | PASS (`768px`) | PASS (`768px`) | PASS (`752.8px`) | Sidebar collapses to mobile toggle; KPI cards wrap cleanly into 2 columns; calendar cells fit cleanly. |
| **1024×768** | PASS (`1008.8px`) | PASS (`1024px`) | PASS (`1008.8px`) | PASS (`1008.8px`) | Persistent sidebar + main content; no horizontal overflow. |
| **1366×768** | PASS (`1351.2px`) | FAIL (`1366.4px`) | PASS (`1351.2px`) | PASS (`1351.2px`) | `+0.4px` subpixel horizontal overflow on Bookings (`main` right edge `1366.4px`). |
| **1440×900** | PASS (`1424.8px`) | PASS (`1440px`) | PASS (`1440px`) | PASS (`1424.8px`) | Clean layout on seed data; KPI currency wraps at 6+ digits; UUID booking IDs push table columns into horizontal scroll. |

---

## 4. Functional Test Results

| Verification Area | Status | Notes |
|---|---|---|
| Service availability (`http://127.0.0.1:8180/prototype/`) | **PASS** | HTTP 200 OK; 0 console errors; 0 network errors (50 requests). |
| 6 Booking Categories (create, default sections, reload, edit) | **PASS** | All 6 categories (`Cab Only`, `Hotel Only`, `Tour Package`, `Full Kerala Package`, `Activity / Experience`, `Custom Package`) persisted and edited cleanly. |
| Draft saving, filter, reopen, and completion | **PASS** | Drafts retain `Draft` status on reopen; `Save booking` requires choosing a lifecycle status; `Confirmed` persists. |
| Category switching & data retention | **PASS** | Switching `Cab Only` -> `Hotel Only` hides Cab, shows retention notice, and restores entered Cab values when re-enabled. |
| Form validation (required, dates, cancellation reason) | **PASS** | Inline errors + `#form-feedback` alert + focus on first invalid field. (Category-specific confirmation rules not yet implemented — see `MDH-QA-003`.) |
| Unsaved-change handling | **PASS** | `"Discard unsaved changes?"` triggers on `Cancel`, sidebar navigation, and `+ New booking`. |
| Search, intersecting filters & CSV export | **PASS** | Search, Status, and Type filters work across `Bookings`, `Follow-ups`, and `Payments & Accounts`; `Export CSV` downloads `mdh-demo.csv` matching visible rows. |
| Due & Credit math & Dashboard Outstanding | **PASS** | `Total 10000`, `Paid 12000` displays `Credit ₹2,000.00`; Dashboard `Outstanding` sums positive dues only without subtracting credits. |
| Customer directory | **PASS (with P3 gap)** | Groups by phone and shows booking count, but `View booking` opens only the first booking (`MDH-QA-009`). |
| Calendar navigation & booking link | **PASS** | `Previous month` / `Next month` shift months cleanly; clicking a trip opens its editor. (`Hotel Only` / `Activity` dates omitted — see `MDH-QA-002`.) |
| Reload persistence & Reset sample data | **PASS** | All changes persist in `localStorage`; `Settings -> Reset sample data` restores `3` seed records cleanly. |
| Malformed storage recovery & failed write handling | **NOT RUN** | Verified in Codex's automated suite (`evidence/browser.json`); not re-triggered manually in this read-only run. |

---

## 5. Accessibility Findings

- **Keyboard Navigation & Focus:** `Tab` traversal across sidebar nav, header, and form controls works with visible focus outlines (`3px solid #91c6aa` / `#397d59`). Mobile drawer `Escape` closes the menu and returns focus to `#nav-toggle`.
- **Form Labels:** All inputs and selects have associated `<label>` elements; inline errors use `aria-invalid="true"` and `aria-describedby`.
- **Color Contrast Failures (WCAG 2.1 AA `< 4.5:1`):**
  - `.muted` (`#66776d`) on `#f4f6f4` page background: **4.37:1** (FAIL).
  - `th` (`#65776b`) on `#f6f8f6` table header background: **4.47:1** (FAIL).
  - (Body text `12.73:1`, `.pill` `7.92:1`, sidebar nav `7.91:1`, `.field-error` `8.98:1` all PASS.)
- **Touch Target Sizes (`< 44×44px`):**
  - `.calendar-list button` (`32px` height), `.btnx` buttons (`38px` height), Calendar `‹`/`›` (`34×38px`), mobile `#nav-toggle` (`42.2×38px`).
- **Required Field Semantics:** Required inputs have HTML `required` attributes (suppressed by `novalidate` on `<form>`), but no visual `*` or `(required)` indicator in the label text.

---

## 6. Prioritized Defect Inventory

| ID | Sev | Area / Component | Viewport | Summary & Suspected Root Cause | Recommended Correction | Agent |
|---|---|---|---|---|---|---|
| **MDH-QA-001** | **P1** | Bookings Table / ID Generation | 1440px+ | Newly created bookings use `"DEMO-" + crypto.randomUUID()` (`prototype.js:718`), making the `Booking ID` column ~41 chars wide and pushing `Status` and `Action` off-screen into horizontal scroll. | Generate short sequential demo IDs (`DEMO-004`, `DEMO-005`, ...) in prototype mode, or constrain ID column width with `text-overflow` / wrapping. | Codex |
| **MDH-QA-002** | **P1** | Bookings Table, Dashboard, Calendar | All | `Hotel Only` (`checkin`) and `Activity / Experience` (`activitydate`) bookings show blank `Travel start` in tables and are omitted from Dashboard `Upcoming travel` and `Calendar`, which read only `record.start`. | Introduce a `tripStartDate(record)` helper falling back to `record.start \|\| record.checkin \|\| record.activitydate?.slice(0, 10)` for display, sorting, and calendar plotting. | Codex |
| **MDH-QA-003** | **P1** | Booking Editor Validation & Labels | All | Category-specific confirmation rules (`docs/02_BOOKING_FORM_SPEC.md` §15) are not enforced when saving non-draft bookings (e.g. `Hotel Only` can be confirmed without hotel/check-in/check-out), and required fields lack visual `*` indicators. | Enforce category-specific confirmation checks in `validation()` (for non-draft, non-Inquiry/Cancelled/Lost statuses) and add accessible `*` required indicators to required labels. | Codex |
| **MDH-QA-004** | **P2** | Form `<select>` Controls | 1440px, 360px | `<select>` elements render at `54.8px` height (vs `37.2px` for inputs) with the `▼` caret wrapped onto a second line below the text (`prototype.css:172-183`). | Apply consistent `.form-select` styling (Bootstrap 5 `form-select` or explicit `appearance: none` + right-aligned SVG chevron + `padding-right: 2.25rem`) so `<select>` matches `<input>` height. | Codex |
| **MDH-QA-005** | **P2** | Dashboard KPIs & Bar Chart | 1440px | KPI currency values wrap mid-number (`₹1,36,500.0` / `0`) at 6+ digits inside the 7-column `.tiles` grid; `"Booking value by type"` bar chart lacks Y-axis/value labels and renders category names as one unaligned middot string. | Use a 4+3 or `minmax(185px, 1fr)` KPI grid with `white-space: nowrap` on amounts; render each bar with its own column wrapper, value label, and centered category label below. | Codex |
| **MDH-QA-006** | **P2** | Status Badges, Sidebar Icons & Header | All | All status pills use identical pale green styling; `Customers` and `Drivers` share the `♙` icon; header shows a stray middot (`"Demo workspace ·"`) before `+ New booking`. | Add semantic status pill classes (`Inquiry`, `Confirmed`/`Advance paid`, `Draft`, `Cancelled`/`Lost`); assign distinct SVG/Bootstrap icons per nav item; remove trailing middot in `index.html`. | Codex |
| **MDH-QA-007** | **P2** | Responsive Overflow & Touch Targets | 360px, 390px, 1366px | `+0.4px` subpixel horizontal overflow on Bookings (`1366.4px`, `390.4px`) and Calendar (`390.4px`); mobile touch targets are `32px`–`38px` tall (<44px). | Ensure `html, body { overflow-x: clip; }` or fix subpixel grid/margin rounding; set `min-height: 44px; min-width: 44px;` on mobile buttons, `.btnx`, and `.calendar-list button`. | Codex |
| **MDH-QA-008** | **P2** | Color Contrast (WCAG AA) | All | `.muted` (`#66776d` on `#f4f6f4` = `4.37:1`) and `th` (`#65776b` on `#f6f8f6` = `4.47:1`) are below `4.5:1`. | Darken muted/table-header text token to `#526358` or `#4d5e53` (`>= 5.8:1` on `#f4f6f4` and `#ffffff`). | Codex |
| **MDH-QA-009** | **P3** | Customers, Follow-ups & Accounts | All | `Customers` `View booking` opens only the first matching booking; `Follow-ups` and `Payments & Accounts` reuse the exact Bookings table columns without showing `Next follow-up` date or payment summary context. | List all customer bookings on Customer cards/detail; add `Follow-up date` column on `Follow-ups` and highlight `Net paid` / `Balance` on `Payments & Accounts`. | Codex |

*(Detailed reproduction steps for each defect are captured in the browser audit log and confirmed in the attached screenshots.)*

---

## 7. Missing Feature Inventory (`FEATURE_GAP`)

The following items are **planned Phase 01+ features** from `docs/02_BOOKING_FORM_SPEC.md`, `docs/07_UI_UX_SPEC.md`, and `wireframes/` that are not yet implemented (not regressions):

1. **Booking Editor (`docs/02` & `wireframes/booking-form.md`):**
   - Repeatable vehicle/driver allocations (multiple legs/dates, fleet vehicle registration & driver mobile read-only display, extra km rate, cab charge line).
   - Repeatable hotel allocations (multiple properties, hotel category, nights derived, room count, extra beds, private supplier cost vs customer selling charge, allocation confirmation status).
   - Repeatable activity allocations & transfer lines.
   - Structured Day-wise Itinerary Editor (add/remove/reorder days and ordered stops, stable day ID, pending-itinerary flag, template loader).
   - Itemized vs Package pricing mode with repeatable customer charge lines, discount/tax lines, and multi-entry payment ledger (receipts & refunds).
   - Form header metadata (booking code, saved/draft badge, last updated timestamp) and section quick-jump tabs/stepper.
   - Action previews: `Save & Create Another`, `Generate Quotation / Confirmation / Itinerary / Driver Trip Sheet`, `WhatsApp` & `Email` previews.
   - Duplicate customer phone/email match suggestion on new booking.
2. **Dashboard & Register (`docs/07`):**
   - Date range filter (`Today`, `Week`, `Month`, `Custom`), `Today's schedule / pickups`, `Overdue & upcoming follow-ups`, `Upcoming hotel check-ins/check-outs`, `Payment dues` panels.
   - Register filters for travel date range, booking date range, source, consultant, payment due, plus pagination and row quick actions.
3. **Calendar & Operations (`docs/07` & `wireframes/calendar.md`):**
   - `Week`, `Day`, and `Agenda` views; event type, status, and staff filters; event detail side panel; linked pickup/hotel/payment/follow-up events.
   - Operational workspaces (`Vehicles`, `Drivers`, `Hotels`, `Packages`, `Activities / Experiences`, `Itineraries`, `Message Templates`, `Staff & Permissions`) currently show placeholder panels.

---

## 8. Booking Editor UX Recommendations

1. **Navigation & Cognitive Load:** Convert the 11 stacked `<details open>` accordions into a sticky section-jump bar / tabbed stepper (`Customer`, `Type & Pax`, `Travel`, `Services`, `Itinerary`, `Pricing & Payments`, `Status & Follow-up`, `Reminders & Notes`) so staff can jump directly to `Pricing` or `Status` without scrolling past 10 sections.
2. **Sticky Footer Action Bar:** Keep `Save booking`, `Save draft`, and `Cancel` accessible in a sticky bottom bar alongside live `Balance / Credit` so staff don't have to scroll to the bottom on long edits.
3. **Logical Field Grouping & Order:** Place `Booking type` at the top (matching `wireframes/booking-form.md`) before or alongside `Customer information` so staff immediately see which service sections apply.
4. **Data-Entry Efficiency:** Add a `"Same as Mobile"` checkbox/button next to `WhatsApp` (per `docs/02`: defaults to mobile only when staff confirms/accepts it) and auto-calculate `Number of travel days` from Pickup/Drop dates.

---

## 9. Design System Recommendations

To support upcoming CRM modules (`Vehicles`, `Drivers`, `Hotels`, `Packages`, `Accounts`, `Communications`) without ad-hoc CSS:
1. **CSS Custom Properties (Tokens):** Define `:root` tokens for `--mdh-primary: #174d37`, `--mdh-surface-pale: #ddebe2`, `--mdh-input-bg: #fffdf2`, `--mdh-text: #26362e`, `--mdh-text-muted: #526358`, `--mdh-border: #dce4df`, and semantic status colors (`--mdh-success`, `--mdh-warning`, `--mdh-danger`, `--mdh-info`).
2. **Typography & Spacing Scale:** Standardize 4px/8px spacing utilities and ensure `tabular-nums` + `nowrap` on all currency cells and KPI figures.
3. **Form Components:** Adopt consistent Bootstrap 5 `.form-control` / `.form-select` sizing (`min-height: 38px` desktop, `44px` on `pointer: coarse` / `<800px` mobile) and unified `.is-invalid` / `.field-error` states.
4. **Semantic Status Badges:** Create a single status-badge helper mapping all 10 lifecycle statuses + `Draft` to distinct, accessible background/border/text pairs (plus text labels, never color alone).
5. **Icons:** Replace ambiguous Unicode symbols (`♙`, `◫`, `▥`) with a lightweight inline SVG icon map.

---

## 10. Consolidated Correction Plan & Next Agent Handoff

1. **Immediate Fixes (P1–P2):** Fix `<select>` rendering (`MDH-QA-004`), short sequential demo IDs (`MDH-QA-001`), `tripStartDate()` fallback for Hotel/Activity (`MDH-QA-002`), category confirmation validation & required `*` markers (`MDH-QA-003`), KPI/bar-chart layout (`MDH-QA-005`), semantic status pills/icons/header middot (`MDH-QA-006`), subpixel overflow & 44px mobile touch targets (`MDH-QA-007`), and WCAG AA muted text contrast (`MDH-QA-008`).
2. **Next Phase 01 UI Increment (`FEATURE_GAP`):** Implement repeatable vehicle/hotel/activity allocations, day-wise itinerary editor, itemized/package charge lines & payment ledger, customer history, and calendar views/filters per `ROADMAP.md`.

- **Recommended Next Agent:** **Codex** (after owner approval of `reports/NEXT-IMPLEMENTATION-TASK.md`).
- **Recommended Model & Reasoning Effort:** **GPT-5.1/5.2 Codex (or current Codex-class model), High reasoning effort**.

---

## 11. Evidence, Source Verification & Blockers

- **Screenshots Saved (`reports/evidence/antigravity/`):**
  - `desktop-1440-dashboard.png`
  - `desktop-1440-booking-editor.png`
  - `desktop-1440-calendar.png`
  - `desktop-1366-dashboard.png`
  - `tablet-768-dashboard.png`
  - `tablet-768-calendar.png`
  - `mobile-360-nav-open.png`
  - `mobile-360-calendar.png`
  - `mobile-360-booking-editor.png`
- **Source Modification Verification:** Read-only audit confirmed; zero edits to `prototype/`, `source/`, `docker/`, `compose.yaml`, or database state; synthetic browser data reset via `Settings -> Reset sample data`.
- **Remaining Blockers:** None for local QA. Owner review and approval required before Codex begins the next implementation increment.

# MDH CRM — Phase 01F-A Independent QA Report

**Final Status:** `MDH_PHASE01FA_MINOR_CORRECTIONS_REQUIRED`  
**Audit Date:** 26 November 2026 (Asia/Kolkata)  
**Auditor:** Antigravity (Independent Read-Only QA)  
**Workspace:** `C:\Users\rough\Documents\Codex\MDH-CRM`  
**Verified Preview:** `http://127.0.0.1:8180/prototype/`

---

## 1. Executive Summary

An independent, read-only QA audit of Phase 01F-A (**Booking Register**, **Booking Detail**, and **Customer CRM**) was performed against `http://127.0.0.1:8180/prototype/` using 10 synthetic bookings (`DEMO-004`–`DEMO-013`, 13 total before reset) in an isolated browser context, with sample data restored via `Settings -> Reset sample data` afterward.

**Overall Result:** Register filtering, pagination, all-page CSV export (with formula-injection protection and privacy exclusion), nested navigation state restoration, customer identity isolation, integer-paise financial summaries, privacy filtering of internal notes/supplier costs/driver mobile, and responsive layouts (`360px`–`1440px`) all **PASSED** with `0` console errors and `0` failed network requests.

**Why `MDH_PHASE01FA_MINOR_CORRECTIONS_REQUIRED`:**
- **1 P2 Defect (`MDH-QA-01FA-01`):** Cancelled hotel allocations (`Allocation status = "cancelled"`) are rendered under **Active travel services -> Accommodation** on Booking Detail and in **Local booking review** instead of being excluded from active arrangements.
- **1 P3 Polish Item (`MDH-QA-01FA-02`):** Customer profile booking history renders date ranges without spacing around `"To"` (`2026-11-28To 2026-12-04`).

---

## 2. Actual Test Results Summary

| Area | Status | Evidence & Notes |
|---|---|---|
| Booking Register search & combined filters | **PASS** | Search matched reference, internal ID, name (`=SUM(1,1)`), phone, email; combined type/status/source/consultant/travel/booking-date/balance filters accurate; reversed date ranges show visible `role="status"` feedback even with `More filters` collapsed; `Clear all filters` and empty state work. |
| Pagination & filter retention | **PASS** | Tested `11` matching rows at `10/page` (`1–10`, `11–11`, `Page 1 of 2` / `Page 2 of 2`, `50/page`). Register -> Detail -> Customer Profile -> Back -> Back and Edit -> Cancel both restored search, filters, and Page 2. |
| Filtered CSV export & formula protection | **PASS** | `mdh-demo_5.csv` (2008 bytes) exported all `11` matching rows across both pages while Page 1 was displayed; `=SUM(1,1)` protected as `"'=SUM(1,1)"`; signed balance `"-4000.00"` preserved; phone, email, private notes, and supplier costs excluded. |
| Booking Detail & privacy | **PARTIAL (P2)** | Reference, overview, pax/child ages, ordered itinerary, financial summary, follow-up, Edit, and Customer Profile links all passed; `PRIVATE_DETAIL_SECRET`, `PRIVATE_ITINERARY_OP_NOTE`, supplier cost `99999`, and driver mobile `9000000101` omitted. **FAIL:** Cancelled hotel allocation (`Hidden Cancelled Resort`) appeared under **Active travel services -> Accommodation** (`MDH-QA-01FA-01`). |
| Customer CRM & identity isolation | **PASS** | Directory search & pagination (`1–10`, `11–11`) passed; same phone `9111111111` with `"Keep as separate customer"` kept `Identity Alpha` and `Identity Beta` completely separate; explicit link on `Sample Guest` (`9000000000`) summed both linked bookings (`₹60,000.00` / `₹20,000.00` / `₹40,000.00`); unlinked `DEMO-010` (`Unlinked Guest`) stayed isolated under **Possible legacy phone matches** without contaminating `Sample Guest`'s contacts or totals. |
| Financial & legacy compatibility | **PASS** | Integer-paise totals, due, settled, and credit (`Credit ₹4,000.00`), unknown legacy booking dates, and existing nested allocations/drafts preserved. |
| Responsive & accessibility (`360`–`1440px`) | **PASS** | `0` horizontal overflow across `360/390/768/1024/1366/1440px` on Register, Detail, and Customer Profile; `38px` desktop / `44px` mobile `<select>` controls with single chevron; `0` touch targets `< 44px` at `360px`/`390px`; visible focus rings. |
| Focused regressions & LAN | **PASS / NOT RUN** | Dashboard (`₹2,22,500.00` / `₹1,03,000.00` / `₹1,23,500.00`), Calendar, unsaved-change prompt, mobile drawer `Escape`, `0` console errors, `0` failed requests. Separate-device LAN test: **NOT RUN** (host-only LAN verified by Codex). |

---

## 3. Prioritized Defect Inventory

| ID | Severity | Component | Reproduction & Details | Root Cause & Recommended Fix | Agent |
|---|---|---|---|---|---|
| **MDH-QA-01FA-01** | **P2** | Booking Detail (`crm-register.js`) & Review (`advanced-editor.js`) | Create a booking with a hotel allocation whose `Allocation status` is `cancelled` (`Hidden Cancelled Resort`). Open **Booking Detail** (`Details`) or **Review booking (local preview)**. **Expected:** Cancelled allocation is excluded from **Active travel services**. **Actual:** `Hidden Cancelled Resort · Alleppey · 2026-12-22 · 2026-12-23 · 1 room(s) · cancelled` renders under **Active travel services -> Accommodation** and in **Local booking review**. | `crm-register.js` (`services()`) and `advanced-editor.js` (`renderReview()`) filter by `rowPopulated(...)` without excluding `String(row.status \|\| "").toLowerCase() === "cancelled"`. Filter out `cancelled` allocations from active service lists and customer-facing review. | Codex |
| **MDH-QA-01FA-02** | **P3** | Customer Profile (`crm-register.js`) | Open **Customer profile** (`Sample Guest`) and inspect **Bookings and trip history**. **Expected:** Spaced date range (e.g. `2026-11-28 to 2026-12-04`). **Actual:** Renders `2026-11-28To 2026-12-04` without a leading space before `To`. | Missing whitespace around `"To"` in the customer profile trip-history date-range formatter. Add spaces (`" to "` or `" To "`). | Codex |

*(Deferred backend CRUD, ledgers, permissions, and live messaging remain `FEATURE_GAP`s per `ROADMAP.md`.)*

---

## 4. Representative Screenshots & Source Integrity

- **Screenshots (`reports/evidence/antigravity/phase01fa/`):**
  - `register-1440.png` — `1440×900` Bookings Register with combined filters & pagination.
  - `booking-detail-1440.png` — `1440×900` Booking Detail (`DEMO-006`) showing `Hidden Cancelled Resort · cancelled` under Active travel services (`MDH-QA-01FA-01`).
  - `customer-profile-1440.png` — `1440×900` Customer Profile (`Sample Guest`) showing isolated linked bookings (`MDH-QA-01FA-02` spacing).
  - `register-360.png` & `customer-profile-360.png` — `360×800` mobile layout with zero overflow and `>= 44px` controls.
- **Source Integrity:** `python tests/verify_sources.py` → `PASS | Preserved source manifest | 43 SHA-256 entries`. Zero application files modified during this audit.
- **Recommended Next Agent:** **Codex**, High reasoning effort (to apply the brief in `reports/PHASE01FA-NEXT-IMPLEMENTATION-TASK.md`).

# MDH CRM — Phase 01F-B2 Independent Transport Management QA Report

**Final Status:** `MDH_PHASE01FB2_QA_APPROVED`  
**Audit Date:** 26 November 2026 (Asia/Kolkata)  
**Auditor:** Antigravity (Independent Read-Only QA)  
**Workspace:** `C:\Users\rough\Documents\Codex\MDH-CRM`  
**Verified Preview:** `http://127.0.0.1:8180/prototype/`

---

## 1. Executive Summary

An independent, read-only QA audit of Phase 01F-B2 (**Vehicle & Driver Catalogue**, **Assignment Conflict Detection**, **Booking Integration & Historical Snapshots**, **Private Transport Cost**, and **Privacy**) was conducted against `http://127.0.0.1:8180/prototype/` in an isolated browser context using synthetic data only, alongside independent execution of `node tests/phase01fb2_logic.test.cjs` (`32/32 PASS`).

**Overall Result:** **PASS** across all functional, scheduling, financial-isolation, privacy, accessibility, and responsive (`360px`–`1440px`) requirements (`0` P0/P1/P2 defects, `0` console errors, `0` failed network requests). Three minor P3 UI polish observations are recorded below for optional future cleanup.

---

## 2. Actual Test Results Summary

| Area | Status | Evidence & Notes |
|---|---|---|
| Logic & math suite (`node tests/phase01fb2_logic.test.cjs`) | **PASS (32/32)** | All 32 transport scenarios passed (identities, exact/zero/negative money, overlap/adjacent/nested/reversed/incomplete windows, self-exclusion, vehicle/driver conflicts, cancelled/draft/hidden exclusions, duplicate reg, capacity, maintenance, archived driver, cost history, decision invalidation). |
| Vehicle & Driver Master (`Vehicles` & `Drivers`) | **PASS** | Create, edit, search, status filter, duplicate registration check (including archived), archive -> reload persistence -> restore-as-inactive -> explicit reactivation, and unavailable/inactive/maintenance flagging in Booking Editor all verified. |
| Assignment conflict detection | **PASS (11/11)** | Same vehicle/different driver, same driver/different vehicle, same vehicle+driver, intra-booking 2-leg overlap, cross-booking overlap blocking `Confirmed` save without reason, no self-conflict on edit, half-open adjacent windows (`10:00`–`12:00` & `12:00`–`14:00`), overnight overlap, equal/reversed/incomplete windows, cancelled/draft/lost/hidden exclusions, and decision invalidation on input edit all verified. |
| Booking integration & historical snapshots | **PASS** | Auto-population of `KL-06-QA-0101` & `9000000901`; renaming & archiving `QA Innova` left saved `DEMO-004` snapshot intact across reload; explicit reassignment & cancelled leg history (`0` active count on `QA Innova`, `1` on `Trial Innova`, omitted from `Active travel services`) verified. |
| Private transport cost & financial isolation | **PASS** | Empty reason & negative `-50` rejected; `0` and `1234.56` accepted; stale detection on edit & revised estimate persistence verified; applying `₹1,234.56` left customer selling (`15000.01`), paid (`1000.02`), due (`₹13,999.99`), charge lines, and hotel private cost (`4500`) unchanged. |
| Privacy & confidentiality | **PASS** | Driver mobile (`9000000901`), licence (`KL06-2026-0001`), supplier cost (`1234.56`), allowances/references, conflict decision reasons, estimate reasons, and internal notes omitted from `Local booking review`, `Booking Detail`, and `Export CSV` (`mdh-demo_7.csv`). |
| Responsive & accessibility (`360`–`1440px`) | **PASS** | `0` horizontal overflow across `360/390/768/1024/1366/1440px` on `Vehicles`, `Drivers`, and `Booking Editor` (with conflict + estimate); `38px` desktop / `44px` mobile `<select>` controls with single chevron; `0` touch targets `< 44px` at `360px`/`390px`/`768px`; visible focus rings; `0` console errors; `0` failed requests. |
| Sample data reset & separate-device LAN | **PASS / NOT RUN** | `Settings -> Reset sample data` restored Bookings (`3` rows) while preserving `Hotels`, `Vehicles`, and `Drivers` catalogues. Separate-device LAN test: **NOT RUN** (host previews verified). |

---

## 3. Prioritized Defect Inventory (Minor P3 Only)

| ID | Severity | Area | Observation & Recommended Improvement | Agent |
|---|---|---|---|---|
| **MDH-QA-01FB2-01** | **P3** | `Drivers` Status Filter | `Drivers` Status filter includes a `maintenance` option even though driver operational status only exposes `active` / `inactive`. Filter options should match driver statuses (`All`, `Active`, `Inactive`, `Archived`). | Codex |
| **MDH-QA-01FB2-02** | **P3** | `Drivers` Directory Card | Driver licence expiry warnings appear during leg assignment in Booking Editor, but no expiry indicator is shown on the `Drivers` directory card. | Codex |
| **MDH-QA-01FB2-03** | **P3** | Transport Estimate History UI | Previous transport estimate history is retained in `costHistory` (`phase01fb2_logic.test.cjs`), but the Booking Editor leg UI does not render a visible list of prior estimate amounts/reasons after reload. | Codex |

*(No P0, P1, or P2 defects found. Live fleet availability, turnaround buffers, authenticated conflict approvals, tariffs, and multi-user locking remain `FEATURE_GAP`s per `ROADMAP.md`.)*

---

## 4. Screenshots, Source Integrity & Readiness

- **Screenshots (`reports/evidence/antigravity/phase01fb2/`):**
  - `vehicles-1440.png`
  - `booking-conflict-estimate-1440.png`
  - `drivers-768.png`
  - `vehicles-360.png`
  - `booking-assignment-360.png`
- **Source Integrity:** `python tests/verify_sources.py` → `PASS | Preserved source manifest | 43 SHA-256 entries`. Zero application files were modified during this audit.
- **Recommended Next Agent:** **Codex**, High reasoning effort (for Phase 01F-B3 / next approved milestone).
- **Readiness:** **Approved (`MDH_PHASE01FB2_QA_APPROVED`)** for local Git commit and next milestone upon owner approval.

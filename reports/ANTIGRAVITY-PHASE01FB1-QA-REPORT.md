# MDH CRM — Phase 01F-B1 Independent QA Report

**Final Status:** `MDH_PHASE01FB1_QA_APPROVED`  
**Audit Date:** 26 November 2026 (Asia/Kolkata)  
**Auditor:** Antigravity (Independent Read-Only QA)  
**Workspace:** `C:\Users\rough\Documents\Codex\MDH-CRM`  
**Verified Preview:** `http://127.0.0.1:8180/prototype/`

---

## 1. Executive Summary

An independent, read-only QA audit of Phase 01F-B1 (**Hotel Master**, **B2B Rate Management**, **Rate Engine**, **Historical Snapshot Protection**, and **Booking Integration**) was conducted against `http://127.0.0.1:8180/prototype/` in an isolated browser context using synthetic data only, alongside independent execution of `node tests/phase01fb1_logic.test.cjs` (`32/32 PASS`).

**Overall Result:** **PASS** across all functional, mathematical, historical-snapshot, privacy, accessibility, and responsive (`360px`–`1440px`) requirements (`0` P0/P1/P2 defects, `0` console errors, `0` failed network requests). Two minor P3 UX observations are recorded for optional future polish.

---

## 2. Actual Test Results Summary

| Area | Status | Evidence & Notes |
|---|---|---|
| Logic & math suite (`node tests/phase01fb1_logic.test.cjs`) | **PASS (32/32)** | All 32 scenarios passed (same/cross-season, checkout-exclusive, 2 rooms, extra guests, supplements, gaps, overlaps, staged/archived/expired exclusions, capacity, snapshots, stale detection). |
| Hotel & Room Master CRUD, archive & restore | **PASS** | Destination filter, search, reference inventory wording (`"No live availability"`, `"Reference inventory 6"`), create/edit/archive/restore, reload persistence, and exclusion of archived properties/rooms from active booking selectors all verified. |
| Rate lifecycle & overlap blocking | **PASS** | Staged creation, replacement (`Stage new version`), `Activate and archive previous version` (retaining both versions in history), overlap activation blocking (`"Overlapping active rate. Resolve the conflict before activation."`), and exclusion of staged/archived/expired rates verified. |
| Rate engine accuracy & error blocking | **PASS** | Verified `₹10,904.00` (4-night cross-season), `₹14,376.00` (2 rooms + 1 extra adult), `₹16,056.00` (2 rooms + 1 extra adult + festive supplement), and clear inline errors for wrong meal plan, capacity overflow, reversed/same-day dates, missing rate, and expired rate. |
| Booking integration & financial isolation | **PASS** | Applying `₹5,600.00` supplier cost preserved selling price (`₹15,000.01`), paid (`₹1,000.02`), and due (`₹13,999.99`); draft/confirm reload persistence verified; cancelled allocations excluded from `Booking Detail` and `Local booking review`. |
| Historical snapshot protection & manual overrides | **PASS** | Archiving/replacing `QA Season v2` with `QA Season v3` left saved `DEMO-004` supplier cost (`₹5,600.00`) and nightly breakdown (`QA Season v2`) untouched across reload. Editing stay dates blocked `Confirmed` save until recalculated or switched to a reasoned manual estimate; empty override reason and negative amounts blocked; valid override saved and preserved prior rate history. |
| Privacy & confidentiality | **PASS** | Private supplier costs (`5600`/`8000`/`9500`), rate version IDs (`QA Season v2`/`v3`), supplier notes (`QA allocation secret note`), and override reasons omitted from `Booking Detail`, `Local booking review`, and `Export CSV`. |
| Responsive & accessibility (`360`–`1440px`) | **PASS** | `0` horizontal overflow across `360/390/768/1024/1366/1440px` on `Hotels` and `Booking Editor` (with estimate panel); `38px` desktop / `44px` mobile `<select>` controls with single chevron; `0` touch targets `< 44px` at `360px`/`390px`/`768px`; visible focus rings; `0` console errors; `0` failed requests. |

---

## 3. Independent Calculation Verification

1. **4-Night Cross-Season Stay (`Demo Fern Lodge` / `Demo Garden Room` / `CP` / 2 guests / `2026-12-18` to `2026-12-22`):**
   - Expected: `2 × ₹2,173.00` (`Dec 18, 19` regular) `+ 2 × ₹3,279.00` (`Dec 20, 21` festive; `Dec 22` checkout excluded) = `₹4,346.00 + ₹6,558.00` = **`₹10,904.00`**.
   - Actual: **`₹10,904.00 · 4 nights`** (exact nightly breakdown matched).
2. **2 Rooms + 1 Extra Adult + Festive Supplement (`2026-12-24` to `2026-12-26`):**
   - Expected per night: Base `2 × ₹3,279.00 = ₹6,558.00` + Extra adult `1 × ₹630.00 = ₹630.00` + Supplement `2 × ₹420.00 = ₹840.00` = `₹8,028.00/night` × 2 nights = **`₹16,056.00`**.
   - Actual: **`₹16,056.00 · 2 nights`** (`Base ₹6,558.00 · Extras ₹630.00 · Supplement ₹840.00` per night).

---

## 4. Prioritized Defect Inventory (Minor P3 Only)

| ID | Severity | Area | Observation & Recommended Improvement | Agent |
|---|---|---|---|---|
| **MDH-QA-01FB1-01** | **P3** | `Settings -> Reset sample data` | Clicking `Reset sample data` restores bookings (`mdh-demo-v1`), leaving custom demo hotels (`mdh-demo-hotels-v1`, e.g., `QA Misty Pines`) intact. Intentional per `PHASE-01FB1-IMPLEMENTATION-REPORT.md`, but adding a `"Reset hotel catalogue"` control in `Settings` would improve demo cleanup. | Codex |
| **MDH-QA-01FB1-02** | **P3** | Staged Rate Editing | Staged-only rates have no direct in-place `Edit` button (staff must click `Stage new version` and archive the superseded draft). Optional convenience improvement for staged drafts. | Codex |

*(No P0, P1, or P2 defects found. Authenticated workbook imports, GST/discount/refund policies, and staff permissions remain `FEATURE_GAP`s per `ROADMAP.md`.)*

---

## 5. Screenshots, Source Integrity & Readiness

- **Screenshots (`reports/evidence/antigravity/phase01fb1/`):**
  - `hotels-1440.png`
  - `booking-estimate-1440.png`
  - `hotels-768.png`
  - `hotels-360.png`
  - `booking-estimate-360.png`
- **Source Integrity:** `python tests/verify_sources.py` → `PASS | Preserved source manifest | 43 SHA-256 entries`. Zero application files were modified during this audit.
- **Recommended Next Agent (for Phase 01F-B2 / next milestone):** **Codex**, High reasoning effort.
- **Readiness:** **Approved (`MDH_PHASE01FB1_QA_APPROVED`)** for local Git commit and Phase 01F-B2 upon owner approval.

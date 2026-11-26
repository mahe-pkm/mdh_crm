# MDH CRM — Phase 01F-C Independent Financial QA Report

**Final Status:** `MDH_PHASE01FC_QA_APPROVED`  
**Audit Date:** 26 November 2026 (Asia/Kolkata)  
**Auditor:** Antigravity (Independent Read-Only QA)  
**Workspace:** `C:\Users\rough\Documents\Codex\MDH-CRM`  
**Verified Preview:** `http://127.0.0.1:8180/prototype/`

---

## 1. Executive Summary

An independent, read-only financial QA audit of Phase 01F-C (**Customer Ledger**, **Supplier Expenses & Settlements**, **Financial Reporting**, and **Cross-Module Consistency**) was conducted against `http://127.0.0.1:8180/prototype/` in an isolated browser context using synthetic data only, alongside independent execution of `node tests/phase01fc_logic.test.cjs` (`56/56 PASS`).

**Overall Result:** **PASS** across all financial-ledger, legacy-opening, supplier-expense/settlement, reporting, CSV, privacy, accessibility, and responsive (`360px`–`1440px`) requirements (`0` P0/P1/P2/P3 defects, `0` console errors, `0` failed network requests).

---

## 2. Actual Independent Test Results

| Area | Status | Evidence & Notes |
|---|---|---|
| Finance logic suite (`node tests/phase01fc_logic.test.cjs`) | **PASS (56/56)** | All 56 assertions passed (integer paise, overprecision/negative/exponent rejection, legacy opening, idempotency/retry, duplicate reference rejection, expense/settlement isolation, over-settlement blocking, report date boundaries, CSV formula protection). |
| Customer ledger & legacy opening (`Payments & Accounts`) | **PASS** | `DEMO-001` (`₹45,000.00` value, `₹15,000.00` undated opening) + `₹5,000.00` (`UPI`, `QA-UPI-101`) + `₹10,000.50` (`Bank transfer`, `QA-NEFT-202`) = `Net recorded paid ₹30,000.50`, `Outstanding ₹14,999.50` with zero double-counting across reload; Booking Editor `Demo net paid (₹)` became `readonly`; duplicate ref (`QA-UPI-101`), zero (`0`), and negative (`-100`) receipts rejected; `DEMO-002` overpayment (`₹10,000.00` on `₹8,500.00`) yielded `Credit ₹1,500.00` without reducing Dashboard `Outstanding` (`₹14,999.50`). |
| Cross-module financial consistency | **PASS (8/8)** | `DEMO-001` (`₹45,000.00` / `₹30,000.50` / `Due ₹14,999.50`) and `DEMO-002` (`₹8,500.00` / `₹10,000.00` / `Credit ₹1,500.00`) matched identically across Booking Editor, Register, Customer Profiles, `Payments & Accounts`, Dashboard, `Follow-ups`, Branded Itinerary Preview, and `Reports`. |
| Supplier expenses & settlements (`DEMO-003`) | **PASS** | `Known supplier estimates ₹4,500.00` stayed separate from `Recorded expenses ₹3,000.00` (`Hotel · Sample Hotel`, `QA Resort`, `EXP-QA-1`); partial settlements (`₹1,000.00` `SET-1` + `₹1,500.00` `SET-2`) reduced `Remaining payable` to `₹500.00`; duplicate ref (`SET-1`) and over-settlement (`₹600.00` > `₹500.00`) blocked; customer value (`₹18,000.00`), charges, and paid (`₹18,000.00`) untouched. |
| Financial reporting & CSV (`Reports`) | **PASS** | Booking-date view (`₹71,500.00` value / `₹33,000.00` undated opening / `₹58,000.50` net paid / `₹14,999.50` due / `₹1,500.00` credit / `₹4,500.00` estimates / `₹3,000.00` expenses / `₹500.00` payable) and Transaction-date view (`2026-11-26`..`26`: excluded undated opening, `₹25,000.50` receipts, `₹3,000.00` expenses, `₹2,500.00` settlements, `₹22,500.50` partial cash movement) verified; reversed range rejected; consultant/status/type filters and CSV exports (`'=SUM(1,1)` formula protection, no phone/email/private notes/payment refs) verified. |
| Privacy, responsive & reset (`360`–`1440px`) | **PASS** | Zero private finance leaks in `Booking Detail`, `Local booking review`, Branded Preview, or Booking Register CSV; `0` horizontal overflow across `360/390/768/1024/1366/1440px` on `Payments & Accounts` and `Reports`; `38px` desktop / `44px` mobile `<select>` controls with single chevron; `>= 44px` mobile touch targets; `0` console/network errors; `Settings -> Reset sample data` restored `DEMO-001`–`DEMO-003` while preserving all catalogues. |

---

## 3. Defects & Remaining Business Decisions

- **Confirmed Defects (P0–P3):** **None (`0`)**.
- **Deferred / Open Owner Decisions (`FEATURE_GAP`):** GST/tax calculation, refunds and reversals, supplier deposits, multi-obligation external reference allocation, expense approval roles, accounting profit recognition, and server-side RBAC/audit remain deferred to backend milestones / owner decisions per `docs/15_DECISIONS_ASSUMPTIONS_OPEN_ITEMS.md`.

---

## 4. Screenshots, Source Integrity & Readiness

- **Screenshots (`reports/evidence/antigravity/phase01fc/`):**
  - `payments-1440.png`
  - `reports-tx-1440.png`
  - `payments-768.png`
  - `payments-360.png`
  - `reports-360.png`
- **Source Integrity:** `python tests/verify_sources.py` → `PASS | Preserved source manifest | 43 SHA-256 entries`. Zero application files modified during this audit.
- **Recommended Next Agent:** **Codex**, High reasoning effort (for Phase 01F-D / Phase 02 upon owner approval).
- **Readiness:** **Approved (`MDH_PHASE01FC_QA_APPROVED`)** for local Git commit and next milestone upon owner approval.

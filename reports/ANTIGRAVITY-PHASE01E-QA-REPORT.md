# MDH CRM — Phase 01E Independent Advanced Booking Editor QA Report

**Final Status:** `MDH_PHASE01E_QA_APPROVED`  
**Audit Date:** 26 November 2026 (Asia/Kolkata)  
**Auditor:** Antigravity (Independent Read-Only QA)  
**Workspace:** `C:\Users\rough\Documents\Codex\MDH-CRM`  
**Verified Preview:** `http://127.0.0.1:8180/prototype/`

---

## 1. Executive Summary

An independent, read-only QA audit of the Phase 01E Advanced Booking Editor was conducted against `http://127.0.0.1:8180/prototype/` using synthetic data in an isolated browser context, with sample data restored via `Settings -> Reset sample data` afterward.

**Overall Result:** **PASS** across all audited functional, financial, privacy, compatibility, accessibility, and responsive areas (`0` P0/P1/P2 defects, `0` console errors, `0` failed network requests). Two minor P3 polish items are documented below for optional cleanup in the next increment.

---

## 2. Actual Test Results Summary

| Audit Area | Status | Key Observations |
|---|---|---|
| Booking categories & switching (all 6) | **PASS** | Relevant sections show/hide; switching preserves entries; hidden services excluded from active totals; incomplete drafts save; confirmation rules focus first invalid field. |
| Repeatable allocations (hotels, vehicles, activities) | **PASS** | Add, edit, reorder (`Move up`/`Move down`), and remove (including primary row) work and persist across reload; fleet fixtures populate reg/mobile; hotel nights derive from dates; mobile controls `44px`. |
| Structured itinerary editor | **PASS** | Add/edit/reorder/remove days and ordered stops persist across reload; `Itinerary pending` flag vs required itinerary enforced; `Travel days override` and out-of-range day reason validated. |
| Customer & passenger information | **PASS** | Duplicate lookup suggests matching customer by phone without silent merge; explicit selection links booking history; `Adults + Kids = Total` and optional/unknown child ages persist. |
| Pricing & financial integrity | **PASS** | `Package` and `Itemized` modes, discounts, zero-value lines, decimal/large INR (`₹12,59,500.50`), `Credit ₹500.00`, private cost exclusion, inactive/hidden exclusion, and duplicate/included-in-package blockers all verified. |
| Booking review & privacy | **PASS** | Customer-facing review matches editor totals/itinerary/pax; `PRIVATE_INTERNAL_NOTE_SECRET`, `PRIVATE_ITIN_OP_SECRET`, and private supplier cost (`99999`) omitted; `<b>Window</b>` HTML-escaped. |
| Legacy & regression safeguards | **PASS** | Dashboard totals, Bookings search/filter/CSV, Calendar, unsaved-change prompt, mobile drawer `Escape`, `0` console errors, `0` failed network requests. |
| Responsive & UI/UX (`360`–`1440px`) | **PASS** | Zero horizontal overflow across all 6 widths; `38px` desktop / `44px` tablet & mobile `<select>` and button heights; single chevron; visible keyboard focus. |

---

## 3. Booking Category, Allocation & Itinerary Verification

- **Categories (`Cab Only`, `Hotel Only`, `Tour Package`, `Full Kerala Package`, `Activity / Experience`, `Custom Package`):** Confirmed dynamic section visibility, data retention across switches, and exclusion of hidden service charges (`₹6,000.00` on `Full Kerala Package` → `₹4,500.00` on `Cab Only` → `₹6,000.00` on switch back).
- **Repeatable Allocations:** Verified multi-row Hotel (`3 nights`, `2 nights`, separate private supplier cost), Vehicle (`DEMO-VEH-01` / `9000000101`, `DEMO-VEH-02` / `9000000102`), and Activity collections, including empty-state text, reordering, primary-row removal confirmation, and reload persistence.
- **Structured Itinerary:** Verified multi-day, multi-stop add/edit/reorder/remove, `Itinerary pending` toggle on `Tour Package`, `Travel days override`, and `Outside travel dates reason` enforcement on out-of-range day dates.

---

## 4. Financial, Legacy Compatibility & Privacy Verification

- **Financial Math:** Verified integer-paise calculation across `₹10,000.00 + ₹12,50,000.55 + ₹0.00 = Gross ₹12,60,000.55`, minus `₹500.05` discount = `Total ₹12,59,500.50`, and `Paid ₹12,60,000.50` → `Credit ₹500.00`. Verified save blockers for extra primary package lines, charge lines on `"Included in package"` allocations, and duplicate linked allocations.
- **Privacy & Escaping:** Confirmed `Local booking review` omits all private supplier costs and internal notes (`PRIVATE_INTERNAL_NOTE_SECRET`, `PRIVATE_ITIN_OP_SECRET`) and renders `<b>Window</b>` as escaped literal text.
- **Legacy Compatibility:** Existing `DEMO-001`–`DEMO-003` fixtures load without mandatory reset, preserve scalar/legacy totals and customer links, and calculate accurately on Dashboard, Register, Calendar, and CSV.

---

## 5. UI/UX & Responsive Findings (`360px`–`1440px`)

- **Zero Horizontal Overflow:** Verified `scrollWidth <= innerWidth` at `360×800`, `390×844`, `768×1024`, `1024×768`, `1366×768`, and `1440×900` on both the Advanced Booking Editor and Booking Review screen.
- **Control Alignment & Touch Targets:** `<select>`, `<input>`, and action buttons (`+ Add hotel allocation`, `Move up`, `Remove`, `Save booking`) measure `38px` at desktop (`1024`–`1440px`) and `44px` at tablet/mobile (`360`–`768px`), with a single right-aligned dropdown chevron.
- **Keyboard & Accessibility:** Focus moves cleanly to newly added itinerary day dates, `Move up` responds to `Enter`, visible focus rings appear on controls, and `Escape` closes the mobile nav drawer and returns focus to `Open navigation`.

---

## 6. Prioritized Defect Inventory (Minor P3 Only)

| ID | Severity | Area | Reproduction & Details | Recommended Correction | Agent |
|---|---|---|---|---|---|
| **MDH-QA-01E-01** | **P3** | Section 06 Activities Copy | Section 06 repeatable group subtitle renders `"activitys"` instead of `"activities"` (naive `+ "s"` pluralization). | Use explicit plural label `"activities"` for the activity collection subtitle in `advanced-editor.js`. | Codex |
| **MDH-QA-01E-02** | **P3** | Charge Line Allocation Link | Changing a linked charge line's `Charge type` away from its allocation's service (e.g., `Hotel` → `Activity`) keeps the stale `allocationId`, showing `"Unavailable allocation"` / `"Check charge lines"` until manually reset to `"No allocation link"`. | Clear `allocationId` to `""` automatically when `Charge type` changes to an incompatible service type. | Codex |

*(No P0, P1, or P2 defects found. Unresolved tax/refund/approval policies and backend persistence remain `FEATURE_GAP`s per `ROADMAP.md`.)*

---

## 7. Screenshots, Source Integrity & Readiness

- **Screenshots (`reports/evidence/antigravity/phase01e/`):**
  - `desktop-1440-allocations-itinerary.png`
  - `desktop-1440-review.png`
  - `tablet-768-editor.png`
  - `mobile-360-allocations.png`
  - `mobile-360-review.png`
- **Source Integrity:** `python tests/verify_sources.py` → `PASS | Preserved source manifest | 43 SHA-256 entries`. Zero source files were modified during this audit.
- **Recommended Next Agent (for Phase 01F / optional P3 cleanup):** **Codex**, High reasoning effort.
- **Readiness for Phase 01E Acceptance:** **Ready for Phase 01E acceptance and local Git commit** upon owner approval.

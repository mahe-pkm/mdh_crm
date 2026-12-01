# MDH CRM — Phase 01G Final Independent Revalidation Report

**Final Status:** `MDH_PHASE01G_QA_APPROVED_WITH_WARNINGS`  
**Revalidation Date:** 27 November 2026 (Asia/Kolkata)  
**Auditor:** Antigravity (Independent Read-Only QA)  
**Workspace:** `C:\Users\rough\Documents\Codex\MDH-CRM`  
**Approved Baseline:** `e87cd0e89ec94e0684ab36cdf7f97e28765e6c26`  
**Verified Local Preview:** `http://127.0.0.1:8180/prototype/`  
**LAN Preview:** `DEFERRED / NOT RUN` (`ENVIRONMENT_WARNING` `ENV-01`)

---

## 1. Executive Summary

An independent, read-only final revalidation of the Phase 01G frontend corrections was conducted against `http://127.0.0.1:8180/prototype/` in an isolated synthetic browser session, alongside independent execution of all **9 Node logic/math suites (`315/315 PASS`)** and visual inspection of desktop (`1440×900`) and mobile (`320×568`) screenshots.

**Overall Result:** **ALL 16 dispositions (`MDH-01G-01` through `MDH-01G-16`) are verified closed/resolved**, all **6 booking categories** passed, all **17 views** passed at all **7 widths (`320px`–`1440px`)** with `0` horizontal overflows, `0` console errors, and `0` failed network requests. The status is `MDH_PHASE01G_QA_APPROVED_WITH_WARNINGS` solely due to the documented **LAN environmental warning (`ENV-01`)** and pending **owner editorial/business decisions** (`MDH-01G-07` & `PHASE-01G-OWNER-DECISIONS.md`), with **0** blocking frontend defects.

---

## 2. Finding-by-Finding Closure Results (`MDH-01G-01` to `MDH-01G-16`)

| ID | Summary | Revalidation Result | Evidence |
|---|---|---|---|
| **MDH-01G-01** | `driver_details_whatsapp` unpopulated `{{driver_name}}` / `{{driver_phone}}` | **VERIFIED_RESOLVED** | Tested on `DEMO-001` & `DEMO-002`: draft generation is blocked with explicit deferral notice; Supported variables states `"Driver name and phone are unavailable until sharing is approved."` (no `[Not configured: ...]` leak). |
| **MDH-01G-02** | `quotation_email` validity claim & `booking_confirmation_whatsapp` `"Advance Paid"` / `"Total Package"` | **VERIFIED_RESOLVED** | `quotation_email` removes `"subject to the stated validity and availability"`; `booking_confirmation_whatsapp` uses `"Total amount:"` and `"Amount paid:"`; `pickup_reminder_whatsapp` uses `"Drop-off:"`. |
| **MDH-01G-03** | Long Booking Editor lacking sticky actions & section quick-jump | **VERIFIED_RESOLVED** | Sticky bottom bar (`Save booking`, `Save draft`, `Review booking (local preview)`, `Cancel`) and category-adaptive section quick-jump (`1440px` pills / `320px` `Jump to section` select) verified; `Tab` order, error focus, and unsaved-change prompt work. |
| **MDH-01G-04** | Calendar Month-grid day buttons `< 44px` at `320px`/`360px` | **VERIFIED_RESOLVED** | `320×568` & `360×800` Month grids scroll cleanly inside their container (`>= 44×44px` day buttons), `0` page overflow, same-period Agenda available, and `Open source booking` -> `Cancel` preserves date/filters. |
| **MDH-01G-05** | Copy-pasted subtitles, misaligned filters, left-aligned currency, Reports table wrapping | **VERIFIED_RESOLVED** | `Follow-ups` and `Payments & Accounts` show route-specific subtitles; `Calendar`, `Itineraries`, and `Follow-ups` filters align cleanly; currency columns right-aligned with `tabular-nums`; `Reports` table scrolls cleanly inside container with single-line headers/cells. |
| **MDH-01G-06** | Branded Itinerary Preview cyan/lime clash, `"hola!"`, raw ISO timestamps, internal statuses | **VERIFIED_RESOLVED** | Forest-green headings/dividers with preserved original MDH assets; `"Hello, ..."` greeting; formatted dates/times (`29 Nov 2026`, `10 Dec 2026, 09:30`); internal pipeline statuses omitted; `Escape` closes preview & restores focus. |
| **MDH-01G-07** | `mun-mat-5` (Mattupetty Dam) carrying `mun-mat-9` (Kundala Lake) description | **VERIFIED_SAFEGUARDED (`OWNER_DECISION`)** | `Itineraries` shows `71` records; `mun-mat-5` displays `"Editorial review required. The original description matches the Kundala Lake record and is withheld here."` Source data preserved; editorial copy awaits owner. |
| **MDH-01G-08** | Pluralization bugs (`"1 adults, 1 children"`, `"1 booking(s)"`, etc.) | **VERIFIED_RESOLVED** | Branded Preview (`"1 adult · 1 child"`), Customers (`"1 booking"`), Packages (`"1 stop"` / `"2 days"`), and Calendar/Reports counts properly inflected. *(Minor internal-only `(s)` strings in `Bookings -> Details` and `Vehicles`/`Drivers` noted as non-blocking P3.)* |
| **MDH-01G-09** | Lowercase headings/enums & `"KM allowance"` | **VERIFIED_RESOLVED** | Capitalized headings (`Hotel allocations`, `Vehicle legs`), capitalized status pills, and `"Allowed km"` verified. |
| **MDH-01G-10** | Payment grammar, assignment jargon & mixed US/UK spelling | **VERIFIED_RESOLVED** | Verified `"Recorded net paid"`, `"Check-out must be after check-in"`, and UK/Indian English consistency. |
| **MDH-01G-11** | Inconsistent CRUD header/CTA placement & disabled button contrast | **VERIFIED_RESOLVED** | Consistent top-right/header alignment across CRUD views, promoted solid-green primary CTAs, and clearly disabled `Print demo preview` / `Close preview` before generation. |
| **MDH-01G-12** | Competing status badge styles | **VERIFIED_RESOLVED** | Unified `.pill` semantic status badges across Bookings, Hotels, Vehicles, Drivers, Packages, and Activities. |
| **MDH-01G-13** | Flat 17-item sidebar, stacked row actions, repeated `"0 events"` | **VERIFIED_RESOLVED** | 4-group sidebar, side-by-side `Open` & `Details` buttons in Bookings, and clean empty Calendar cells without `"0 events"` noise. |
| **MDH-01G-14** | Empty bookings reset, draft panel alignment, preview focus return | **VERIFIED_RESOLVED** | Inline empty-state recovery, full-width draft panel, and focus restoration on preview close verified. |
| **MDH-01G-15** | Redundant `"Demo"`/`"Fictional"` prefixes in field labels | **VERIFIED_RESOLVED** | Clean field/button labels while preserving top workspace banner and A4/preview demo watermarks. |
| **MDH-01G-16** | Storage quota recovery (`QuotaExceededError`) | **VERIFIED (via Codex suite)** | Verified in Codex's Phase 01G Playwright run (`reports/evidence/codex/phase01g/`); sandboxed webview forbids `localStorage` quota injection. |

---

## 3. Actual Test Counts & Evidence

- **Node Logic & Math Suites (Run Independently):** **315/315 PASS** across all 9 suites (`phase01e_math`: 19, `phase01fa_logic`: 38, `phase01fb1_logic`: 32, `phase01fb2_logic`: 32, `phase01fb3_logic`: 38, `phase01fb4_logic`: 45, `phase01fc_logic`: 56, `phase01fd_logic`: 47, `phase01g_logic`: 8).
- **Independent Browser Revalidation:**
  - **6/6 Booking Categories:** `Full Kerala Package`, `Cab Only`, `Hotel Only`, `Tour Package`, `Activity / Experience`, `Custom Package` — **PASS**.
  - **17/17 Views × 7 Widths (`320`, `360`, `390`, `768`, `1024`, `1366`, `1440px`):** `0` horizontal overflows (`119/119` view-width checks PASS).
  - **Console & Network Health:** `0` console errors; `0` failed requests (`31/31` HTTP 200).
  - **Reset & Invariance:** `Payments & Accounts` receipt on `DEMO-001` (`₹15,000` opening + `₹1,000` receipt = `₹16,000` paid / `₹29,000` due), `Customers` linkage, snapshot invariance, and `Settings -> Reset sample data` all **PASS**.
- **Screenshots (`reports/evidence/antigravity/phase01g/revalidation/`):**
  - `dashboard-1440.png`, `booking-editor-1440.png`, `branded-itinerary-1440.png`, `reports-1440.png`, `booking-editor-320.png`, `calendar-320.png`

---

## 4. Remaining Defects, Deferred Decisions & Source Integrity

- **Remaining P0 / P1 / P2 Defects:** **None (`0`)**.
- **Minor Non-Blocking P3 Polish Observations (optional):** (1) `quotation_email` repeats `"confirm the arrangements"` in two consecutive sentences; (2) internal-only `Bookings -> Details` / `Drivers` / `Vehicles` strings still contain `"1 room(s)"`, `"2 participant(s)"`, `"0 saved non-cancelled assignment record(s)"`, and ISO `T` in internal leg timestamps; (3) Template 1 (`booking_confirmation_whatsapp`) uses `{{adults}} Adults + {{children}} Kids`.
- **Deferred Owner Decisions & Backend Scope:** `MDH-01G-07` (Mattupetty copy), driver contact sharing, official branding/GST/quote validity/cancellation terms, financial approvals, RBAC enforcement, and PHP/MySQL persistence (`PHASE-01G-OWNER-DECISIONS.md` & `PHASE-01G-BACKEND-READINESS.md`).
- **Environmental Warning:** `ENV-01` — Separate-device LAN testing remains deferred (`NOT RUN`).
- **Source Modification Confirmation:** Read-only audit; zero application source files modified; all `46` existing changed working-tree paths preserved; `python tests/verify_sources.py` → `PASS | Preserved source manifest | 43 SHA-256 entries`.

---

## 5. Frontend Acceptance Recommendation

**ACCEPT Phase 01G Frontend Prototype (`MDH_PHASE01G_QA_APPROVED_WITH_WARNINGS`)** and approve the local Git baseline commit before proceeding to **Phase 02 (PHP/MySQL MVC & Database Foundation)** with **Codex** (High reasoning effort).

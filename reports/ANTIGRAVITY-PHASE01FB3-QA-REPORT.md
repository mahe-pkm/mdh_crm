# MDH CRM — Phase 01F-B3 Independent Itinerary Migration QA Report

**Final Status:** `MDH_PHASE01FB3_QA_APPROVED_WITH_WARNINGS`  
**Audit Date:** 26 November 2026 (Asia/Kolkata)  
**Auditor:** Antigravity (Independent Read-Only QA)  
**Workspace:** `C:\Users\rough\Documents\Codex\MDH-CRM`  
**Verified Localhost Preview:** `http://127.0.0.1:8180/prototype/`  
**LAN Preview:** `BLOCKED` (environmental warning — workstation Wi-Fi IP changed; no LAN listener active)

---

## 1. Executive Summary

An independent, read-only QA audit of Phase 01F-B3 (**71 Sightseeing Records**, **Package & Activity Management**, **Booking Integration & Historical Snapshots**, and **Branded Customer Itinerary Preview**) was conducted against `http://127.0.0.1:8180/prototype/` in an isolated browser context using synthetic data only, alongside independent execution of `node tests/phase01fb3_logic.test.cjs` (`37/37 PASS`).

**Overall Result:** **PASS** across all localhost functional, migration, financial-safeguard, privacy, branding, accessibility, and responsive (`360px`–`1440px`) requirements (`0` P0/P1/P2 defects, `0` console errors, `0` failed network requests). Status is `MDH_PHASE01FB3_QA_APPROVED_WITH_WARNINGS` solely due to the documented **LAN environmental warning** (separate-device LAN testing is `BLOCKED` until an approved listener is bound to the current workstation IP).

---

## 2. Actual Test Results Summary

| Area | Status | Evidence & Notes |
|---|---|---|
| Migration logic suite (`node tests/phase01fb3_logic.test.cjs`) | **PASS (37/37)** | All 37 scenarios passed (71 records/IDs, destination/direction counts, duplicate labels, filter/archive, date alignment, snapshot isolation, privacy/escaping). |
| Sightseeing catalogue (71 records) | **PASS** | Verified `71` records (`Munnar` 55, `Cochin` 6, `Thekkady` 10 across `7` directions), combo filters, search (`Jeep Safari` -> 3 IDs), duplicate-name isolation (`mun-coc-14` archived while `mun-vir-8` stayed active across reload), unreviewed source description disclaimer, and no auto-charge on booking selection. |
| Package & Activity lifecycle | **PASS** | Created/versioned/archived/restored `QA Munnar Escape` (v1 -> v2 -> v3) and `QA Bamboo Rafting`; verified reference-only preferences, invalid price rejection (`-50`, `abc`), and reload persistence. |
| Booking integration & historical snapshots | **PASS** | Template copy & travel-date alignment (`2026-12-10`–`12`), populated-itinerary protection, catalogue + manual stops, day/stop reordering, and snapshot preservation (`DEMO-004` kept `version 2` after `v3` archive/reload). |
| Financial safeguards | **PASS** | Applying package/sightseeing/activity left `15000.01` selling, `1000.02` paid, `₹13,999.99` due, `4500` hotel cost, and `1234.56` transport cost untouched; duplicate charge prevention verified in Package & Itemized modes. |
| Branded customer itinerary preview | **PASS (with P3 gap)** | Opened from `Itineraries` and `Booking Detail`; all 4 MDH assets (`logo.webp`, `hero_bg.png`, `sep_1.png`, `sep_2.png`) loaded HTTP 200; active hotel/transport shown with cancelled hotel excluded; `<b>Test</b>` HTML-escaped; missing-data bookings handled cleanly; zero privacy/policy leaks. *(Inclusions/Exclusions not rendered — `MDH-QA-01FB3-01`.)* |
| Responsive & accessibility (`360`–`1440px`) | **PASS** | `0` horizontal overflow across `360/390/768/1024/1366/1440px` on `Packages`, `Activities`, `Itineraries`, and Branded Preview; `38px` desktop / `44px` mobile `<select>` controls with single chevron; `>= 44px` mobile touch targets; focus return on `Close preview`; `0` console/network errors. |
| LAN continuity | **BLOCKED (Env)** | Workstation Wi-Fi IP changed (`192.168.1.10` no longer assigned; runtime policy blocked starting a new LAN listener). Separate-device LAN testing **NOT RUN**. |

---

## 3. Prioritized Defect & Gap Inventory (Minor P3 Only)

| ID | Severity | Area | Observation & Recommended Improvement | Agent |
|---|---|---|---|---|
| **MDH-QA-01FB3-01** | **P3 / FEATURE_GAP** | Branded Customer Preview | Package/leg `Inclusions` and `Exclusions` are not rendered in the Branded Customer Itinerary Preview. Pending owner commercial text approval, consider rendering approved customer-facing inclusions/exclusions in a future increment. | Codex |
| **MDH-QA-01FB3-02** | **P3** | Branded Preview Keyboard UX | Clicking `Close preview` returns focus to the triggering button, but pressing `Escape` does not close the inline preview region. Adding `Escape` key handling is a minor accessibility polish. | Codex |

*(No P0, P1, or P2 defects found.)*

---

## 4. Environmental Warning (LAN Access)

- **Status:** `BLOCKED` / `NOT RUN` for separate-device LAN testing.
- **Cause:** The workstation Wi-Fi IP changed from `192.168.1.10` to `10.152.33.134`, and runtime policy prevented binding a new LAN listener on port `8180`. This is an environmental/network configuration issue, not an application defect.

---

## 5. Screenshots, Source Integrity & Readiness

- **Screenshots (`reports/evidence/antigravity/phase01fb3/`):**
  - `sightseeing-1440.png`
  - `packages-1440.png`
  - `branded-preview-1440.png`
  - `packages-768.png`
  - `sightseeing-360.png`
  - `branded-preview-360.png`
- **Source Integrity:** `python tests/verify_sources.py` → `PASS | Preserved source manifest | 43 SHA-256 entries`. Zero application files modified during this audit; `itinerary-source-integrity.json` confirmed 71/71 records and 4/4 brand assets.
- **Recommended Next Agent:** **Codex**, High reasoning effort (for Phase 01F-B4 / next approved milestone, plus optional LAN listener restoration if cross-device testing is desired).
- **Readiness:** **Approved with Environmental Warning (`MDH_PHASE01FB3_QA_APPROVED_WITH_WARNINGS`)** for local Git commit and Phase 01F-B4 upon owner approval.

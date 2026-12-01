# MDH CRM — Phase 01G UI/UX & Visual Consistency Audit

**Scope:** All 17 sidebar views + `Booking Detail`, `Customer Profile`, and `Booking Editor` (`+ New booking` & `DEMO-001`) at `1440×900`, plus responsive checks across `320px`–`1440px`.

## 1. Overall Coherence & Visual Hierarchy
- **Outer Shell:** Deep forest-green sidebar (`#174d37`), sticky white header, and light neutral canvas (`#f4f6f4`) provide a clean, credible internal CRM shell.
- **Module Stitching Gaps:** Because modules were integrated incrementally across Phases 01D–01F-D, several UI patterns diverge:
  - `Follow-ups` and `Payments & Accounts` still display Bookings' subtitle (`"Search and manage demo booking records."`).
  - CRUD modules (`Vehicles`/`Drivers`, `Hotels`, `Packages`/`Activities`) place `+ Add` buttons in three different locations with inconsistent button variants.
  - KPI tiles are white cards on grey canvas in `Dashboard`/`Reports`, vs grey boxes inside a white card in `Payments & Accounts`.
  - Four different status badge styles exist across modules.
  - **Branded Itinerary Preview** uses a cyan/lime `"m"` theme that clashes with the forest-green CRM palette.

## 2. Ergonomics & Staff Workflow Efficiency
- **Booking Editor (`DEMO-001`):** `4,352px` tall with `151` controls and all 11 sections expanded simultaneously, with no sticky bottom Save/Draft/Cancel bar and no section quick-jump.
- **Table Readability:** `Bookings` stacks `Open` and `Details` vertically (inflating row height) and left-aligns currency columns; `Reports` squeezes 14 columns into desktop width, causing `"Settlement / s"` and `"QA Consultan / t"` mid-word wrapping.
- **Responsive & Accessibility:** `0` horizontal page overflow across all 17 views at `320/360/390/768/1024/1366/1440px`; `38px` desktop / `44px` mobile `<select>` controls with single chevron; `78/78` labeled controls; `Escape` drawer focus return verified; `0` console/network errors. Only 7-column Month-grid day buttons at `320px` (`36.2px`) and `360px` (`41.9px`) fall below `44px` width.

## 3. Representative Screenshots (`reports/evidence/antigravity/phase01g/`)
- Desktop (`1440×900`): `desktop-1440-dashboard.png`, `desktop-1440-bookings.png`, `desktop-1440-booking-editor.png`, `desktop-1440-doc-centre.png`, `desktop-1440-msg-templates.png`, `desktop-1440-staff-permissions.png`
- Mobile (`320×568`): `mobile-320-nav-drawer.png`, `mobile-320-booking-editor.png`, `mobile-320-calendar.png`, `mobile-320-bookings.png`

# Independent Antigravity QA — Phase 01F-B2

Await owner approval for read-only QA. Use an available Gemini Pro-class model with Medium reasoning and isolated synthetic Playwright contexts at http://127.0.0.1:8180/prototype/. Read PHASE-01FB2-IMPLEMENTATION-REPORT.md. Evidence is under reports/evidence/phase-01fb2/.

- Verify master create/edit, registration uniqueness, status and search, archive/restore-as-inactive, stable IDs and a failed write/retry. Confirm booking reset preserves both catalogues.
- Verify repeatable cab rows, legacy and manual assignments, separate vehicle and driver overlap warnings, adjacency, invalid/incomplete windows, cancelled legs, same-record suppression, new saved conflicts from another tab and invalidation of earlier decisions as inputs change. Test an inactive or maintenance assignment with an explicit reason. Treat local reasons as synthetic evidence only.
- Check archived and renamed resource snapshots through reload, reassignment and cancellation. Confirm private manual estimates and previous decisions remain isolated from customer charges, paid amounts, customer projections and standard CSV. Use synthetic data only.
- Exercise all six booking categories and the hotel apply/history regression. Inspect desktop and mobile controls, visible focus, overflow, keyboard navigation, dropdowns and console/network errors. Record separate-device LAN status independently if available.
- Record actual PASS, FAIL, BLOCKED and NOT RUN with reproduction steps and screenshots. Distinguish approved prototype requirements from deferred policy, authentication, availability and concurrent multi-user scheduling. Return to the owner checkpoint.

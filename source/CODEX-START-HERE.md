# MDH CRM — Continue Development from GPT Handoff

Act as the lead implementation engineer for Munnar Dreams Holidays CRM.

## Sources
Read `mdh-codex-handoff/AGENTS.md`, README, handoff index and relevant specifications, SQL, API contracts and wireframes. The original handoff is authoritative for business requirements. `mdh-prototype/` contains the initial GPT-generated frontend. Preserve both source directories unchanged; integrate into an isolated working directory. This prompt authorizes only the readiness audit and prototype integration, not the original prompt's backend implementation milestone. Report any conflicts before proceeding.

## Stack
HTML5, CSS3, Bootstrap 5, vanilla JavaScript, PHP 8.2+, MySQL 8.0+, modular MVC. No unnecessary frameworks.

## Current task
Complete Phase 00 technical readiness and integrate the existing Phase 01 frontend prototype locally.
1. Inspect both source directories and relevant specifications; check existing workspace and Git status before writing.
2. Validate PHP, MySQL, Composer, Git, extensions and local server readiness. Do not install system-wide software or modify existing databases without approval.
3. Establish persistent project memory and Git governance; preserve existing work.
4. Audit the prototype against original requirements, particularly docs 02 and 07.
5. Reuse existing code wherever practical; do not regenerate the entire application.
6. Launch the prototype locally.
7. Perform actual browser-based functional and visual testing.
8. Fix existing frontend defects in the working copy.
9. Verify all six booking categories, create/edit/draft, type changes, filters, navigation, calculations, local persistence, calendar, CSV and reset.
10. Check desktop, tablet and mobile layouts at 390, 768 and 1366 px; capture screenshots and console errors.
11. Identify unfinished modules and specification gaps.
12. Prepare a detailed plan for completing Phase 01.

## Restrictions
Local only. Preserve original specifications. Synthetic data only. No production deployment, Git push, PHP or MySQL feature implementation, or automatic progression. Do not fabricate test results. Report blockers and assumptions. Only one active write owner.

## Project memory
Maintain AGENTS.md (preserve original rules), PROJECT-STATE.md, CURRENT-TASK.md, HANDOFF.md, DECISIONS.md, ROADMAP.md and CHANGELOG.md in the working project.

## Final deliverables
Working local preview URL; desktop/mobile screenshots; technical readiness report; functional and visual QA results; modified files; remaining gaps; next phase plan; Git status and unresolved blockers. Distinguish actual runtime tests from static checks. Release write ownership.

Final status: MDH_PROTOTYPE_LOCAL_READY, MDH_PROTOTYPE_READY_WITH_WARNINGS or MDH_BLOCKED. Stop and wait for owner approval.

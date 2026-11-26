# MDH CRM local development

Preview: http://127.0.0.1:8180/prototype/

Use PowerShell in this repository with Docker Desktop in Linux container mode. If .env is absent, copy .env.example to .env and replace the four password placeholders with different generated local values. Keep the same .env for existing volumes.

```powershell
docker compose config --quiet
docker compose up -d --build --wait
docker compose ps
docker compose restart app db
docker compose stop
docker compose --profile test stop
```

Stop preserves both named volumes. Run up again to resume. If 8180 is taken, set MDH_APP_PORT to an available port and MDH_QA_URL to the matching browser endpoint. Only the app publishes a host port. Apache mounts the working prototype read-only.

## Verify the supplied SQL and runtime

```powershell
python -X utf8 tests/verify_database.py dev
docker compose --profile test up -d --wait
python -X utf8 tests/verify_database.py test
python -X utf8 tests/verify_database.py verify
python -X utf8 tests/verify_runtime.py
```

The verifier removes the original CREATE DATABASE / USE preamble in memory, confirms the schema and scoped identity, then applies the SQL. Verify checks database metadata, reruns, isolation and restart persistence. The application runner and migration ledger behavior belong to Phase 02.

## Check the browser and sources

```powershell
node --check prototype/assets/prototype.js
python -X utf8 tests/verify_sources.py
python -m pip install --target .qa-tools playwright==1.65.2
$env:PYTHONPATH=(Resolve-Path .qa-tools).Path
python -X utf8 tests/browser_qa.py
```

The suite uses installed Edge and fresh synthetic browser contexts. Set MDH_BROWSER_CHANNEL=chrome to use Chrome. The baseline script was run before the prototype was amended. The final test results and screenshots are in reports/evidence/. Original archive files live under source/. The working prototype and locally served Bootstrap 5.3.3 stylesheet and MIT license are under prototype/. In the preview, Settings → Reset sample data restores fixtures.
## Phase 01D revalidation

With the same Playwright setup and local preview running:

```powershell
$env:MDH_QA_EVIDENCE='reports/evidence/phase-01d'
python -X utf8 tests/browser_qa.py
python -X utf8 tests/phase01d_qa.py
```

The focused suite uses Edge and Chrome. It runs entirely with synthetic data in disposable browser contexts. The pre-change prototype snapshot and before/after evidence are retained under reports/evidence/phase-01d/.

## Phase 01E checks

With the preview and existing Playwright environment running, use node tests/phase01e_math.test.cjs, python tests/phase01e_candidate.py, python tests/phase01e_qa.py, and the existing browser and targeted regression scripts. Set MDH_QA_EVIDENCE to reports/evidence/phase-01e to keep evidence for this phase separate. See reports/PHASE-01E-IMPLEMENTATION-REPORT.md.

## Phase 01F-A checks

With the preview and existing Playwright environment running, use node tests/phase01fa_logic.test.cjs and python tests/phase01fa_qa.py. Set MDH_QA_EVIDENCE to reports/evidence/phase-01fa. See reports/PHASE-01FA-IMPLEMENTATION-REPORT.md for the complete checks and recovery snapshot.

## Phase 01F-A closure checks

Run `python -X utf8 tests/phase01fa_closure_qa.py` in the existing Playwright environment. The checks use Edge and Chrome at desktop and phone widths. See reports/PHASE-01FA-CLOSURE-REPORT.md for the regression details and Phase 01F-B1 handoff.

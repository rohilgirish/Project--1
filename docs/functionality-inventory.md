# LabTrace AI — Complete Functionality Inventory & Quality Audit

This inventory audits every route, page, component, modal, button, link, dropdown, input, upload action, filter, tab and export control across the LabTrace AI platform.

**Audit Date**: 2026-11-30  
**Environment**: Localhost (Chrome DevTools / React 19) & Production Firebase Hosting  
**Status Key**:
- `WORKING`: Genuinely operational, tested, persisted, and verified.
- `PARTIAL`: Partially functional; operates on mock or legacy resistor-only models, or lacks cross-page propagation.
- `BROKEN`: Fails on execution, lacks required backend/persistence bindings, or crashes.
- `INTENTIONALLY_UNAVAILABLE`: Gated by prerequisite (e.g. Chrome Gemini Nano flags/download).
- `PLACEHOLDER`: Hardcoded mock data without real business logic.

---

## 1. Route & Page Inventory

| Route | Page Component | Expected Behaviour | Current Status | Issues & Architectural Inconsistencies |
| :--- | :--- | :--- | :---: | :--- |
| `/` | `LandingPage.tsx` | Scientific hero, product preview, 100 cases summary, gateway status, CTAs. | **WORKING** | Links to `/overview`, `/experiments`, GitHub work properly. |
| `/overview` | `OverviewPage.tsx` | Forest-green hero, live metrics, 9 discipline shortcuts, 6 featured cases, recent workspace runs, new experiment modal. | **PARTIAL** | "New experiment" dialog only lists Ohm's law protocol (`P-001`). Multidisciplinary experiments could not be created from modal. |
| `/experiments` | `ExperimentsPage.tsx` | Catalogue tab (100 cases, search, discipline filters, sort, view toggle, pagination) & Workspace tab. | **PARTIAL** | Cases in catalogue were decoupled from `state.runs`. Creating custom runs required manual navigation. |
| `/experiments/:id` | `LabCatalogPage.tsx` | Individual experiment workspace with 5 tabs, equations, observation matrix, SVG chart, evidence, AI review, export. | **PARTIAL** | Saved only to `localStorage['labtrace.training.v1.*']`. Not saved to IndexedDB; evidence and findings did not propagate to Evidence Library or Review Queue. |
| `/lab-catalog` | `LabCatalogPage.tsx` | Alias for `/experiments`. | **WORKING** | Renders `ExperimentsPage`. |
| `/lab-catalog/:id` | `LabCatalogPage.tsx` | Alias for `/experiments/:id`. | **PARTIAL** | Same localStorage isolation as above. |
| `/runs/:id` | `ExperimentWorkspacePage.tsx` | Persistent experiment run workspace with tabs for Protocol, Observations, Evidence, Findings, Report. | **PARTIAL** | Hardcoded to resistor voltage/current (`MeasureTable`), nominal resistance in $\Omega$, and Ohm's law rules. Cannot render multidisciplinary experiments. |
| `/protocols` | `ProtocolsPage.tsx` | Browse protocols, create new protocol, local AI draft extraction from text. | **PARTIAL** | Only seeded `P-001` Ohm's law. Default creation was hardcoded to nominal resistance in $\Omega$ and resistor steps. AI extraction only extracted resistor schemas. |
| `/protocols/:id` | `ProtocolEditorPage.tsx` | Edit protocol steps, description, versioning, nominal tolerance. | **PARTIAL** | Tied to nominal resistance in $\Omega$ and resistor step kinds. |
| `/evidence` | `EvidenceLibraryPage.tsx` | Aggregate evidence across all runs, image/note view, download, delete, on-device AI extraction, discrepancy creation. | **PARTIAL** | Only showed evidence from `state.runs` (`LT-001`, `LT-002`). Evidence uploaded in 100-case catalog was ignored. Missing search, discipline filter, run filter. |
| `/review` | `ReviewQueuePage.tsx` | Aggregate findings across runs, filter by experiment/status/source, actions (confirm, correct, dismiss, reopen). | **BROKEN** | Only inspected `r.checks.filter(c => !c.ok)`. Completely ignored `r.findings`! Lacked action buttons, review rationale modals, and discipline filters. |
| `/compare` | `CompareRunsPage.tsx` | Compare multiple saved runs side-by-side, check numerical consistency, reference deviations, completeness. | **PARTIAL** | Hardcoded to calculate and compare mean resistance in $\Omega$ (`calculateMeanResistance`). Erroneously compared non-electrical quantities as resistance. |
| `/reports` | `ReportsPage.tsx` | Reproducibility passports, protocol requirements, raw observations, findings, cloud narrative generation. | **PARTIAL** | Hardcoded to evaluate Ohm trials (`assessOhmTrial`) and resistance in $\Omega$. Blocked non-Ohm passport generation. |
| `/settings` | `SettingsPage.tsx` | Gateway configuration, Prompt API availability check, export backup, import restore, reset workspace. | **PARTIAL** | Backup/restore and reset only handled seed state; lacked discipline-wide coverage and confirmation safeguards. |
| `/setup` | `SetupPage.tsx` | Hardware readiness and Chrome Gemini Nano flag diagnostics. | **WORKING** | Displays accurate setup instructions. |

---

## 2. Granular Control & Feature Inventory

| Page | Control / Element | Source File | Data Dependency | Expected Behaviour | Actual Behaviour | Status | Correction Required |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- |
| **Overview** | "New experiment run" button | `OverviewPage.tsx` | `state.protocols` | Open modal to create run for ANY discipline. | Only shows `P-001` Ohm's law. | **PARTIAL** | Seed and expose protocols for all 100 cases (`P-LAB-001`..`P-LAB-100`). |
| **Overview** | Featured Experiment Cards | `OverviewPage.tsx` | `labCases` | Click card to open experiment. | Navigates to `/experiments/:id`. | **WORKING** | Preserved with KaTeX rendering. |
| **Overview** | Discipline Shortcut Cards | `OverviewPage.tsx` | `labCases` | Click to filter catalogue by discipline. | Navigates to `/experiments?discipline=...`. | **WORKING** | Preserved. |
| **Overview** | Legacy Demo Run Toggle | `OverviewPage.tsx` | `state.runs` | Toggle visibility of legacy demo runs. | Toggles `LT-001`/`LT-002`. | **WORKING** | Preserved. |
| **Experiments** | "100-Case Catalogue" Tab | `ExperimentsPage.tsx` | `labCases` | Browse, search, filter, paginate all 100 cases. | Displays grid or table view. | **WORKING** | Preserved. |
| **Experiments** | View Mode Toggle | `ExperimentsPage.tsx` | UI state | Switch between Grid cards and Table rows. | Switches view cleanly. | **WORKING** | Preserved. |
| **Experiments** | Sort Dropdown | `ExperimentsPage.tsx` | `labCases` | Sort by Discipline, ID, Title. | Sorts properly. | **WORKING** | Preserved. |
| **Experiments** | Pagination | `ExperimentsPage.tsx` | Filtered list | Page through cases. | Updates active page. | **WORKING** | Preserved. |
| **Case Workspace** | "Save to Workspace" Action | `LabCatalogPage.tsx` | `WorkspaceContext` | Persist current case as an `ExperimentRun` in IndexedDB. | Missing! Only saved to localStorage. | **BROKEN** | Add "Save / Sync to Workspace" binding case to `state.runs` and IndexedDB. |
| **Case Workspace** | Observation Inputs | `LabCatalogPage.tsx` | `draft.trials` | Edit trial values with instant deterministic re-eval. | Recalculates via `evaluateCase`. | **WORKING** | Preserved and synced with run record. |
| **Case Workspace** | SVG Scatter Chart | `TrialChart.tsx` | Trial results | Visualize readings vs reference line and tolerance band. | Displays chart and distinguishes missing values. | **WORKING** | Preserved. |
| **Case Workspace** | Evidence Photo Upload | `LabCatalogPage.tsx` | Session image | Upload and attach photo to run. | Stored in memory only. | **PARTIAL** | Attach to persistent `run.evidence` so it appears in Evidence Library. |
| **Case Workspace** | Gemini Nano Review | `LabCatalogPage.tsx` | Prompt API | Run on-device evidence review. | Prompts local AI. | **WORKING** | Preserved. |
| **Case Workspace** | Gemini 3.5 Cloud Summary | `LabCatalogPage.tsx` | Firebase AI SDK | Consent modal with SHA-256 digest + cloud execution. | Generates cloud summary. | **WORKING** | Preserved. |
| **Run Workspace** | Measure Table | `MeasureTable.tsx` | `run.measurements` | Record observations for any scientific formula. | Hardcoded to Voltage/Current/Resistance. | **BROKEN** | Generalize table to render arbitrary `run.fields` and compute via `evaluateCase`. |
| **Run Workspace** | Equipment Conditions | `EquipmentConditions.tsx` | `run.resistor` | Document equipment and ambient conditions. | Hardcoded to "Nominal resistance (Ω)". | **BROKEN** | Generalize to generic target reference, units, and equipment settings. |
| **Evidence Library** | Evidence Grid | `EvidenceLibraryPage.tsx` | `state.runs.flatMap` | Aggregate evidence across all runs. | Only had 2 legacy items. | **PARTIAL** | Include evidence from multidisciplinary runs; add filter by run and discipline. |
| **Evidence Card** | Download Action | `EvidenceCard.tsx` | `item.dataUrl` | Download evidence file. | Missing or unhandled. | **PARTIAL** | Implement functional file download. |
| **Evidence Card** | Delete with Confirmation | `EvidenceCard.tsx` | `deleteEvidence` | Delete evidence item. | Directly calls `deleteEvidence`. | **PARTIAL** | Add confirmation dialog and prune linked findings. |
| **Evidence Card** | Multimodal AI Analysis | `EvidenceCard.tsx` | Gemini Nano | Extract instrument readings from photo. | Runs Prompt API extraction. | **WORKING** | Fixed run ID propagation to attach findings to run. |
| **Review Queue** | Finding Actions (Confirm/Correct/Dismiss/Reopen) | `ReviewQueuePage.tsx` | `run.findings` | Human review actions with rationale audit logging. | Missing! Page had 0 interactive actions. | **BROKEN** | Implement review action modal, transition engine, and audit logging. |
| **Review Queue** | Filters | `ReviewQueuePage.tsx` | UI state | Filter by Experiment, Discipline, Status, Source. | Missing. | **BROKEN** | Add filter controls. |
| **Compare Runs** | Quantity-Aware Comparison | `CompareRunsPage.tsx` | `runA`, `runB` | Compare compatible runs; reject incompatible comparisons. | Only computed mean resistance in $\Omega$. | **BROKEN** | Compare arbitrary quantities with unit matching and reject incompatible cross-discipline comparisons. |
| **Reports** | Reproducibility Passport | `ReportsPage.tsx` | `run`, `passport` | Generate verified passport for any experiment. | Hardcoded to Ohm's law checks. | **BROKEN** | Generalize `buildPassport` to support all 100 cases with deterministic rules. |
| **Reports** | Cloud Narrative | `ReportsPage.tsx` | Firebase AI SDK | Consent-gated narrative generation. | Works on Ohm's law. | **PARTIAL** | Support arbitrary multidisciplinary summaries. |
| **Protocols** | Protocol Creation | `ProtocolsPage.tsx` | `state.protocols` | Create protocol for any of the 9 disciplines. | Hardcoded to resistor inputs. | **BROKEN** | Generalize creation form with formula, units, discipline, and custom steps. |
| **Protocols** | AI Protocol Extraction | `ProtocolsPage.tsx` | Gemini Nano | Draft protocol from research text. | Works but forced resistor fields. | **PARTIAL** | Support generalized parameter extraction. |
| **Settings** | Backup Export / Import | `SettingsPage.tsx` | IndexedDB | Export/import complete workspace JSON. | Existed. | **PARTIAL** | Validate bundle schema and handle all 100 cases, evidence blobs, and drafts. |
| **Settings** | Reset Workspace | `SettingsPage.tsx` | IndexedDB | Reset database with confirmation. | Existed. | **PARTIAL** | Ensure clean reset and re-seeding of all 100 templates. |

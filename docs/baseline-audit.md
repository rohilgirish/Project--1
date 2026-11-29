# LabTrace AI — Baseline System Audit & Specification Analysis

**Document Version**: 1.0  
**Date**: 2026-11-29  
**Specification Reference**: `LabTrace_AI_Phased_Antigravity_Specification_v2.docx` (Authoritative V2.0, 29 Nov 2026)  
**Historical Reference**: `LabTrace_AI_Master_Development_Blueprint.docx` (V1.0 Contextual Blueprint)  
**Visual Reference**: `docs/screenshots/baseline/desktop-1440px-approved-baseline.png` (Extracted from V2.0 media)  

---

## 1. Executive Summary & Project Understanding

### 1.1 Product Definition & Mission
**LabTrace AI** (interface brand: `labtrace.`, tagline: `EXPERIMENTAL INTEGRITY` / `Scientific reproducibility & experimental evidence intelligence`) is an intelligent research workspace engineered for the **Google #BuildHybridAI Hackathon 2026**.

The core premise: **"Every experiment should be reproducible."**

Undergraduate physics/electronics students, laboratory instructors, and academic research teams routinely experience lost experimental context, missing environmental parameters (e.g., ambient temperature, instrument scale factors), and undetected inconsistencies between physical bench notes and photographic multimeter evidence. These discrepancies often surface days or weeks later when students attempt to write formal laboratory reports or when peers attempt replication.

Existing solutions fall into two flawed extremes:
1. *Conventional ELNs & Spreadsheets* (e.g., SciNote, LabArchives): Passive record keepers that enforce data entry formatting but lack semantic understanding to detect subtle contradictions between written notes and instrument photos.
2. *Generic Cloud Chatbots*: Subject to arithmetic hallucinations, unavailable offline in shielded/underground laboratory basements, and prone to exposing sensitive, pre-publication laboratory research to external servers.

### 1.2 The LabTrace Solution
LabTrace bridges this gap through a **private, offline-first, dual-engine hybrid architecture**:
1. **Human-Approved Protocol Specification**: Transforms experimental guidelines into typed, immutable documentation requirements with explicit numeric tolerances.
2. **Deterministic Verification Engine**: Executes 100% reproducible, zero-hallucination mathematical validations (e.g., Ohm's law $R(\Omega) = 1000 \times V / I(\text{mA})$, finite bounds, paired readings, required trial counts).
3. **Firebase AI Logic Semantic Engine**: Leverages on-device Gemini Nano (via Chrome Prompt API) to extract visible facts from equipment display photos (multimeters, oscilloscopes) and cross-reference them with student notes and protocol clauses.
4. **Privacy-Preserving Hybrid Router**: Strictly routes raw bench data to `ONLY_ON_DEVICE`. Employs `ONLY_IN_CLOUD` exclusively for approved, data-minimized cross-run comparisons and narrative synthesis, requiring explicit modal user consent bound to a cryptographic payload hash.
5. **Human-in-the-Loop Audit Trail**: Enables students and instructors to confirm, correct, or dismiss findings with recorded rationales, generating a traceable **Reproducibility Passport** exportable as JSON and printable as a clean A4 PDF.

### 1.3 Authoritative Scientific, Cryptographic & Inference Disclaimers
Specification V2.0 mandates the following scientific and architectural boundaries:
1. **Prompt API Availability**: `LanguageModel.availability()` returns four distinct states: `"available"`, `"downloadable"`, `"downloading"`, or `"unavailable"`. The application must accurately distinguish these states without false "model ready" claims.
2. **Hardware Eligibility**: Hardware eligibility is not guaranteed by total RAM or reported shared GPU memory alone. Component updater policies, system background tasks, and Chrome execution flags dictate actual runtime model loading.
3. **Storage Encryption**: IndexedDB and localStorage do not automatically provide application-level encryption. Unencrypted local records must never be described as secure storage for real confidential research records.
4. **Audit History Integrity**: Application-level append-only audit history is not tamper-proof against local database modification or malicious clients.
5. **Documentation Completeness vs Reproducibility**: Documentation completeness (satisfying protocol checklist items) is a measure of record coverage, **not** proof of scientific reproducibility or physical truth.
6. **Scientific Calculation Scope**: GUM uncertainty and thermal drift analysis are optional extensions requiring appropriate instrument specifications and measurement data. Baseline validation focuses on deterministic Ohm's law ($R = 1000 \cdot V / I$).
7. **Inference Provenance**: Successful cloud fallback does not establish successful on-device inference. T03–T06 and T09 remain BLOCKED until genuine local inference has been demonstrated.

---

## 2. Visual Design System & UI Specification Lock

Specification V2.0 establishes a permanent lock on the visual identity, superseding earlier generic dashboard mockups.

### 2.1 Color Tokens
- **Canvas / App Background**: `#F6F5F0` (warm off-white research paper tone)
- **Card / Surface**: `#FFFEFA` (crisp document surface)
- **Sidebar Background**: `#EFEEE7` (subtle contrast boundary)
- **Dividers & Rules**: `#DEDFD6` (1px delicate scientific borders)
- **Primary Ink**: `#232A24` (deep charcoal text)
- **Muted Ink**: `#606B63` (subdued labels and metadata)
- **Forest Green Accent**:
  - Primary Action / Brand: `#345B45`
  - Dark Active State: `#244334`
  - Selected Row / Pill: `#E8EDE4`
- **Amber Warning**: `#925B22` (background `#F9F0DF`)
- **Crimson Error**: `#A33D37` (background `#F9E9E6`)
- **Technical Indicator**: `#365D75` (real cloud execution badge)

### 2.2 Typography & Density
- **Headings & Titles**: `Source Serif 4` (academic journal aesthetic).
- **Body & UI Controls**: `IBM Plex Sans` (clarity and high legibility).
- **Scientific Readings, Units, IDs & Code**: `IBM Plex Mono` (monospace alignment for numbers, tolerances, and UUIDs).
- **Geometry**: 224px sticky sidebar, 59px top navigation bar, 5px corner radius, 14px body text, 12–13px compact controls.
- **Strict Aesthetic Prohibitions**: Gradients, glassmorphism, card grids everywhere, decorative emoji/sparkles, oversized shadows, chatbot chat bubbles, and hover bouncing.

### 2.3 Route & Navigation Structure
The application defines 11 distinct routes:
1. `/` and `/setup`: Product landing, hardware/browser readiness, local model initialization, safe cloud connectivity check.
2. `/overview`: High-level experiment catalog, status filters, open finding counts, quick actions.
3. `/protocols`: Versioned protocol repository, draft creation, sample loading.
4. `/protocols/:id`: Immutable approved protocol viewer and draft revision editor.
5. `/experiments`: Run index and new experiment modal.
6. `/runs/:id`: Central workspace featuring five tabs:
   - `Protocol`: Read-only view of the approved protocol snapshot bound to this run.
   - `Observations`: Input table for nominal values, instrument settings, and trial pairs ($V$ in volts, $I$ in mA, calculated $R$).
   - `Evidence`: Uploaded image/text files linked to specific protocol steps.
   - `Findings`: Discrepancies flagged by deterministic checks and semantic AI.
   - `Report`: Run summary and completeness score.
7. `/evidence`: Cross-run evidence library, MIME validation, metadata tags.
8. `/review`: Aggregated finding review queue across all active runs.
9. `/compare`: Side-by-side run comparative analysis with delta calculation.
10. `/reports`: Reproducibility passport generator, JSON export, and print stylesheet.
11. `/settings`: Firebase configuration, AI gateway telemetry log, privacy toggles, cache and storage management.

---

## 3. Prototype Audit & Technical Gap Analysis

Based on Section 06 of Specification V2.0 and the prototype blueprint:

| Functional Area | Existing Prototype State | Specification V2.0 Requirement | Gap & Remediation |
| :--- | :--- | :--- | :--- |
| **Shell & Routing** | Flat HTML with manual DOM manipulation; pseudo-navigation via CSS classes. | Modular React 19 + TypeScript + Vite; deep linkable browser routes. | Port UI to React while maintaining 100% token fidelity. |
| **Protocol Management**| Single hardcoded Ohm's law template; mutating a protocol modifies past runs. | Versioned protocol schema (`ProtocolVersion`); immutable snapshots bound to runs. | Implement versioned schemas with cryptographic hashes (`sourceHash`). |
| **Observation Inputs** | Basic table for $V$ and $I$; naive inline calculation. | Typed measurement specifications, input validation, NaN guards, stale-state flags. | Zod validation; invalidate verification when inputs change. |
| **Evidence Storage** | Base64 strings saved in `localStorage`; hardwired to step S4; 1 MB limit. | Dexie.js / IndexedDB storing binary Blobs; linkable to any protocol step. | Implement IndexedDB storage with URL Object lifecycle management. |
| **Verification Engine**| 4 procedural `if` conditions in `app.js` (`checks()`). | Dual Engine: Deterministic rule verification + Firebase AI Logic semantic extraction. | Author deterministic rules engine and connect real Gemini Nano. |
| **Review Workflow** | Single toggle marking finding as acknowledged. | Full state machine: `Open`, `Confirmed`, `Corrected`, `Dismissed`, `Reopened` with immutable audit events. | Build `reviewFinding` reducer logging old/new states, rationales, and timestamps. |
| **Privacy & Routing** | No AI gateway; single toggle in settings without enforcement. | Hardcoded policy: `ONLY_ON_DEVICE` for private data; `ONLY_IN_CLOUD` with cryptographic modal consent. | Implement privacy gateway before any SDK call. |
| **Reporting & Export** | Simple JSON dump of `localStorage`. | Cryptographically verifiable Reproducibility Passport; A4 print stylesheet. | Format passport JSON; author `@media print` CSS for clean PDF output. |
| **Storage Layer** | `localStorage` (`labtrace.workspace.v1`), max ~5MB. | IndexedDB tables for protocols, runs, evidence blobs, findings, and telemetry. | Implement Dexie database layer with migration scripts. |

---

## 3.1 Approved Frontend Source Audit & Verification (Section A Deliverable)

The official prototype source package `LabTrace_Frontend_Source.zip` (16,794 bytes) was placed in the workspace root and extracted into `reference/approved-frontend/`.

### 3.1.1 Cryptographic File Inventory & Checksums
All files from the source archive have been preserved without modification:

| File Path | Size (Bytes) | SHA-256 Cryptographic Checksum | Purpose & Description |
| :--- | :--- | :--- | :--- |
| `reference/approved-frontend/index.html` | 534 | `0281c25e55f3e10f77d68d48af2544d6739c1ffcb061ceda4cac7b849a1ef9be` | Minimal shell, viewports, skip-links, and app mount element. |
| `reference/approved-frontend/styles.css` | 11,597 | `343adce0c63ba23353ee630c6c4677a16f851305d68ec58ad8cd7ace64114d53` | Paper aesthetic styling, typography tokens, grid layout, responsive sidebar. |
| `reference/approved-frontend/app.js` | 33,443 | `9d3bdea66293ccbbab21d90c35df404e271142c75d77721a26c7e3f67e1a081b` | Vanilla DOM state machine, protocol store, check functions, report generator. |
| `reference/approved-frontend/README.md` | 3,226 | `be49bd0879aa5addea41e2b5beaf07060ff6908c64679fe79d618741708c8fe1` | Prototype usage manual, architectural boundary statement, and verification notes. |

### 3.1.2 Runtime Prototype Verification Evidence
The prototype was executed locally in Chrome on `http://localhost:8000/` (via `python -m http.server 8000`):
- **Desktop Layout (1440 × 900)**: Verified 224px navigation sidebar, breadcrumb header, card layout, and high-contrast accessible controls. Screenshot archived at: [docs/screenshots/baseline/approved-frontend-desktop-1440.png](file:///c:/Users/Lenovo/Desktop/project---1/docs/screenshots/baseline/approved-frontend-desktop-1440.png).
- **Mobile Layout (375 × 812)**: Verified responsive column wrapping, collapsible navigation drawer, touch targets, and mobile form readability. Screenshot archived at: [docs/screenshots/baseline/approved-frontend-mobile-375.png](file:///c:/Users/Lenovo/Desktop/project---1/docs/screenshots/baseline/approved-frontend-mobile-375.png).
- **Interactive User Journeys Audited**:
  1. *Navigation*: Clean switching across Overview, Protocols, Experiments, Evidence, Review Queue, Compare Runs, Reports, and Settings.
  2. *Experiment Creation*: Successfully initialized run `LT-2026-0301-01` bound to Ohm's Law protocol snapshot.
  3. *Measurements & Calculations*: Real-time voltage ($V$) and current ($I$) input with immediate resistance ($R = 1000 \cdot V / I$) calculation and nominal error delta.
  4. *Evidence Uploads*: Verified PNG, JPEG, and TXT file uploads (capped at 1 MB) bound to step S4.
  5. *Validation & Findings*: Deterministic validation flagged paired reading shortages and nominal tolerance deviations.
  6. *Review Queue*: Verified acknowledge toggle and human reviewer note appending.
  7. *Comparison*: Side-by-side delta visualization between run pairs.
  8. *Report Export*: Clean JSON workspace export and `@media print` A4 report rendering.

### 3.1.3 Authoritative Design Tokens Specification Lock
Specification V2.0 and the approved prototype source lock the visual identity permanently. Phase 2 React components must use these exact CSS custom properties:

```css
:root {
  /* Color Palette */
  --paper: #f6f5f0;        /* Canvas / application background (warm academic paper tone) */
  --surface: #fffefa;      /* Card, section, and table background (crisp document surface) */
  --ink: #232a24;          /* Primary body typography and headings (deep charcoal) */
  --muted: #606b63;        /* Subtitles, secondary labels, metadata, and borders */
  --line: #dedfd6;         /* 1px delicate scientific dividers and table row borders */
  --green: #345b45;        /* Primary action button, brand icon, focus highlight */
  --green-dark: #244334;   /* Primary button active and hover state */
  --selected: #e8ede4;     /* Active navigation row and selected pill background */
  --warn: #925b22;         /* Amber warning status indicator and text */
  --warn-bg: #f9f0df;      /* Warning callout and badge background */
  --error: #a33d37;        /* Crimson error badge, deletion actions, failure indicator */
  --error-bg: #f9e9e6;      /* Error callout and alert background */
  --blue: #365d75;         /* Cloud execution indicator and technical metadata */

  /* Typography Stack */
  --serif: 'Source Serif 4', 'Iowan Old Style', 'Palatino Linotype', Palatino, Georgia, serif;
  --sans: 'IBM Plex Sans', 'Aptos', 'Segoe UI', system-ui, sans-serif;
  --mono: 'IBM Plex Mono', 'Cascadia Mono', Consolas, monospace;

  /* Geometry & Radii */
  --radius: 5px;           /* Standard subtle border-radius across buttons, cards, inputs */
}
```

### 3.1.4 Layout System & Component Catalog
1. **Shell & Navigation Sidebar**:
   - `width: 224px` sticky desktop sidebar with subtle `border-right: 1px solid var(--line)`.
   - Brand block: 16px padding, 22px SVG experiment flask/grid icon, `labtrace.` logotype with uppercase `small` tagline `EXPERIMENTAL INTEGRITY`.
   - 8 primary navigation buttons (`Overview`, `Protocols`, `Experiments`, `Evidence library`, `Review queue`, `Compare runs`, `Reports`, `Settings`). Active state styled with `background: var(--selected); color: var(--green); font-weight: 600;`.
   - Footer indicator: Live status dot (`.status-dot`), storage mode (`Local workspace`), and version (`v0.1`).
2. **Topbar & Header**:
   - `height: 59px`, `border-bottom: 1px solid var(--line)`, `padding: 0 24px`.
   - Left: Breadcrumb hierarchy (`Workspace / <Section> / <EntityID>`).
   - Right: Network status badge (`Network available` / `Offline`) and AI gateway status pill (`AI not connected` / `Gemini Nano`).
3. **Workspace & Aside Split View**:
   - Primary column (`.workspace`): Title, metadata tags (`Physics / Experiment`, `LT-001 · Protocol v1.0 · Draft`), action buttons (`All runs`, `New run`, `Run verification`), tab bar (`Protocol`, `Observations`, `Evidence`, `Findings`, `Report`).
   - Aside column (`.aside`, `340px` sticky right drawer): Real-time documentation review findings, gap summaries, and scientific completeness progress indicator.
4. **Form Controls & Measurement Grid**:
   - Measurement Table: Monospace trial index (`01`, `02`), numeric inputs for Voltage ($V$) and Current ($I$ in mA), real-time calculated resistance $R = 1000 \cdot V / I$ formatted to 2 decimals, and delete action.
   - Text inputs, textareas, selects: `border: 1px solid var(--line); border-radius: var(--radius); padding: 7px 10px; font-family: var(--sans); font-size: 13px;`.
   - Focus state: `outline: 2px solid var(--green); outline-offset: 1px;`.
5. **Findings & Evidence Components**:
   - `.finding`: Bordered cards with status dot (amber for warning), finding title, requirement detail, step linkage button (`View step S2`), and reviewer notes.
   - `.evidence-grid`: Responsive card grid displaying image thumbnails, file metadata, associated protocol step badge, and preview modal trigger.
   - `.stats`: 4-column counter block displaying quantitative counts (`Experiments: 2`, `Protocols: 1`, `Review items: 2`, `Evidence: 2`).
6. **Responsive Breakpoints**:
   - `@media (max-width: 1060px)`: Aside collapses beneath workspace; statistics convert to 2-column grid.
   - `@media (max-width: 800px)`: Sidebar collapses off-canvas with fixed hamburger toggle (`.mobile-menu`); full mobile form optimization.
   - `@media print`: Hides sidebar, topbar, action buttons, footer, and toast; formats clean A4 black-and-white laboratory passport.

### 3.1.5 Known Prototype Deficiencies & Production Boundaries
- **Storage**: Prototype relies on unencrypted `localStorage` (`labtrace.workspace.v1`) with ~5 MB browser quota; Phase 3 must replace this with IndexedDB (Dexie.js) supporting binary Blobs.
- **Verification**: Only 4 procedural `if` statements in `checks()`; Phase 5 must introduce the full deterministic mathematical engine (GUM uncertainty, thermal coefficients) plus semantic AI extraction.
- **AI Integration**: AI is completely disconnected in prototype (explicitly labeled in Settings); Phase 1/5 connects Firebase AI Logic.
- **Review State Machine**: Prototype only supports binary acknowledge toggle; Phase 6 introduces 5-state lifecycle (`Open`, `Confirmed`, `Corrected`, `Dismissed`, `Reopened`) with immutable audit trails.

---

## 4. Hardware, Browser & Runtime Assessment

Host machine telemetry was gathered on 2026-11-29:

- **Operating System**: Windows 11 Home Single Language (Build 26100).
- **Browser**: Google Chrome **158.0.8127.37** (64-bit).
  - *Assessment*: Exceeds the minimum Chrome 139+ requirement for Prompt API and Gemini Nano on-device execution.
- **CPU / RAM**: 32 GB RAM (32,961,912 KB total; 12.2 GB available).
  - *Assessment*: Well above the 16 GB threshold required to load and run 4-bit quantized Gemini Nano in browser memory.
- **Storage**: 126.9 GB free on drive `C:`.
  - *Assessment*: Plenty of storage for Chrome component downloads (~2–4 GB for Gemini Nano weights).
- **GPU**: Intel(R) Arc(TM) Graphics (Driver 32.0.101.8132).
  - *Assessment*: Compatible with DirectML and WebGPU acceleration in Chromium.
- **Developer Runtimes**:
  - Node.js: `v24.19.0` (LTS-class modern runtime).
  - npm: `11.17.0`.
  - Git: `2.51.1.windows.1`.
  - Python: `3.12.10`.

---

## 5. Technical Issues, Blockers & Mitigation Plan

### 5.1 Blocker Registry

```mermaid
flowchart TD
    B1["BLOCKER-001 [RESOLVED]<br/>LabTrace_Frontend_Source.zip"] --> M1["Status: Extracted & verified in reference/approved-frontend/;<br/>SHA-256 validated; Desktop & Mobile screenshots captured;<br/>Design tokens locked for Phase 2."]
    B2["BLOCKER-002 [RESOLVED]<br/>Firebase Project Config"] --> M2["Status: Configured for labtrace-ai-6bd20;<br/>T01, T07, T08 verified live."]
    B3["BLOCKER-003 [RESOLVED]<br/>App Check Registration"] --> M3["Status: reCAPTCHA Enterprise & localhost debug token active;<br/>T02 verified live with attestation."]
    B4["BLOCKER-004 [ACTIVE GATE]<br/>Chrome Prompt API Flags"] --> M4["Status: LanguageModel.availability() returns 'unavailable';<br/>User enables flags in interactive Chrome session;<br/>Fail-closed & cloud fallback verified."]
```

1. **BLOCKER-001 (Critical for Phase 2 UI Port) — RESOLVED**:
   - *Status*: `LabTrace_Frontend_Source.zip` (16,794 bytes) extracted to `reference/approved-frontend/`.
   - *Artifacts*: `index.html`, `styles.css`, `app.js`, `README.md` verified with SHA-256 checksums. Verified in Chrome with desktop & mobile screenshots.

2. **BLOCKER-002 (Critical for Phase 1 Hybrid AI Proof) — RESOLVED**:
   - *Status*: Firebase project `labtrace-ai-6bd20` configured in `.env.local`. Authenticated connection verified.

3. **BLOCKER-003 (High for Phase 1 Cloud & App Check) — RESOLVED**:
   - *Status*: Firebase App Check debug token registered and reCAPTCHA Enterprise configured; cloud requests verified with live attestation.

4. **BLOCKER-004 (Active Hardware / Flag Gate for Local Gemini Nano)**:
   - *Issue*: Chrome Prompt API `LanguageModel.availability()` returns `"unavailable"`.
   - *Impact*: Local on-device inference tests (T03–T06, T09) fail closed or remain blocked until user enables flags and component finishes downloading in regular Chrome profile.
   - *Action*: Enable `#prompt-api-for-gemini-nano` and `#optimization-guide-on-device-model` in regular Chrome session.

---

## 6. Proposed Implementation Plan by Phase

- **Phase 0 (CURRENT)**: Baseline inspection, hardware audit, architectural decisions, blocker identification. **(COMPLETE — Awaiting User Approval)**.
- **Phase 1**: Standalone Firebase AI Logic Hybrid Inference verification harness:
  - Install `@firebase/app`, `@firebase/ai`, `@firebase/app-check` (or official pinned bundle).
  - Test real on-device text generation.
  - Test real on-device multimodal extraction (reading sample multimeter photo).
  - Test cloud execution with App Check debug token.
  - Test safe fallback when local model is unavailable.
- **Phase 2**: Scaffold React 19 + TypeScript + Vite project, incorporating extracted tokens and approved layout from `LabTrace_Frontend_Source.zip`.
- **Phase 3**: Implement Dexie IndexedDB schemas, Zod validation models, UUID generators, and migration logic.
- **Phase 4**: Implement Protocol Intelligence, versioning, requirement extraction, and Ohm's law template.
- **Phase 5**: Build Evidence Ingestion pipeline and Dual-Engine Verification (deterministic math + semantic AI).
- **Phase 6**: Build Review Queue, Finding State Machine, and Immutable Audit Event logging.
- **Phase 7**: Implement Privacy Gateway (`ONLY_ON_DEVICE` / `ONLY_IN_CLOUD`), Consent Modal with cryptographic payload preview, and telemetry tracking.
- **Phase 8**: Implement Reproducibility Passport generation, JSON export, A4 print stylesheet, and offline PWA Service Worker.
- **Phase 9**: Execute 20–30 synthetic benchmark tests, measure latency/precision/recall, conduct accessibility audit, and configure Firebase Hosting.
- **Phase 10**: Finalize documentation, author README.md, prepare Devpost submission copy, record 3-minute demo script, verify open-source Apache 2.0 license.

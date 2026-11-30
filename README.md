<div align="center">

<img src="public/favicon.svg" alt="LabTrace AI Logo" width="52" height="52" />

# LabTrace AI

### Every experiment tells a story. Make it traceable.

A local-first scientific documentation, deterministic verification, and privacy-preserving hybrid AI workspace across 100 multidisciplinary laboratory experiments.

[Live Application](https://labtrace-ai-6bd20.web.app) · [Interactive Demo (LAB-045)](https://labtrace-ai-6bd20.web.app/experiments/LAB-045) · [System Architecture](#hybrid-ai-architecture) · [Installation](#installation-and-configuration)

[![CI](https://github.com/rohilgirish/Project--1/actions/workflows/ci.yml/badge.svg)](https://github.com/rohilgirish/Project--1/actions)
![React 19](https://img.shields.io/badge/React-19-23382D?style=flat-square&logo=react&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-Strict-345B45?style=flat-square&logo=typescript&logoColor=white)
![Firebase AI Logic](https://img.shields.io/badge/Firebase_AI_Logic-Hybrid-365D75?style=flat-square&logo=firebase&logoColor=white)
![IndexedDB](https://img.shields.io/badge/Storage-IndexedDB_(Dexie)-232A24?style=flat-square)

<br />

<img src="docs/screenshots/readme/landing-desktop.png" alt="LabTrace AI Hero Landing Page showcasing live deterministic verification and multidisciplinary experiment library" width="100%" />

</div>

---

## Table of Contents

- [Project Overview](#project-overview)
- [Problem Statement](#problem-statement)
- [Core Capabilities](#core-capabilities)
- [Application Screenshots](#application-screenshots)
- [Hybrid AI Architecture](#hybrid-ai-architecture)
- [Scientific Verification Engine](#scientific-verification-engine)
- [Multidisciplinary Experiment Catalogue](#multidisciplinary-experiment-catalogue)
- [Research Workspace Modules](#research-workspace-modules)
- [Privacy and Security Architecture](#privacy-and-security-architecture)
- [Technology Stack](#technology-stack)
- [Repository Structure](#repository-structure)
- [Installation and Configuration](#installation-and-configuration)
- [Testing Instructions](#testing-instructions)
- [Deployment](#deployment)
- [Verification Results](#verification-results)
- [Known Limitations](#known-limitations)
- [Future Development](#future-development)
- [License](#license)

---

## Project Overview

**LabTrace AI** is a browser-local scientific experiment verification and research integrity platform designed for university laboratories, teaching curricula, and technical documentation workflows. It separates deterministic mathematical verification from qualitative AI assistance, ensuring that floating-point calculations, tolerance evaluations, and documentation completeness checks execute locally in TypeScript without model hallucination.

| 100 | 9 | 300 | 8 | 11 | 243 |
| :---: | :---: | :---: | :---: | :---: | :---: |
| Experiment Templates | Scientific Disciplines | Synthetic Trial Fixtures | Workspace Modules | IndexedDB Tables | Automated Tests (18 Suites) |

---

## Problem Statement

Experimental records in teaching and research laboratories frequently suffer from:

1. **Unverified Calculations & Missing Readings**: Incomplete trial logs, transcription errors, and silent zero-substitution distort computed quantities.
2. **Fragmented Evidence**: Bench notes, instrument photographs, and protocol versions are scattered across notebooks and ad-hoc files without traceability.
3. **Unsafe Cross-Quantity Comparisons**: Comparing runs across mismatched scientific units, calculation models, or protocol revisions produces invalid conclusions.
4. **Cloud AI Privacy Risks**: Uploading raw laboratory notes, student observations, or instrument imagery to third-party cloud APIs compromises research confidentiality.

LabTrace AI addresses these gaps through a local-first IndexedDB architecture, deterministic rule-based verification, strict scientific comparison gating, and fail-closed hybrid AI boundaries.

---

## Core Capabilities

- **Local-First Research Documentation**: All protocols, experimental runs, trial readings, evidence items, and review events persist locally in an 11-table IndexedDB database (`Dexie.js`).
- **Deterministic Scientific Calculations**: Evaluates formulas, finite signed outputs, valid zero results, missing-value boundaries, and tolerance bands deterministically in TypeScript.
- **Independent Experimental Runs**: Supports creating isolated, uniquely identified runs (`+ New Run`) per experiment template with complete state, note, and evidence isolation.
- **Versioned Experimental Protocols**: Binds every run to an immutable protocol snapshot and version identifier to preserve auditability over time.
- **Evidence Management**: Links bench notes and local instrument photographs (`PNG`/`JPEG`) directly to protocol steps (`S1`–`S4`) with search, filtering, and download controls.
- **Human Review Workflows**: Tracks documentation gaps and numerical discrepancies through an auditable state machine (`Open`, `Pending verification`, `Confirmed`, `Corrected`, `Dismissed`, `Reopened`).
- **Scientific Comparison Compatibility**: Enforces unit, calculation model, field schema, assumption, and protocol-version equality before permitting arithmetic deltas.
- **Consent-Gated Hybrid AI**: Runs private semantic evidence review strictly on-device via Gemini Nano (`ONLY_ON_DEVICE`), and gates cloud synthesis (`gemini-3.5-flash-lite`) behind SHA-256 payload digests and Firebase App Check.
- **Documentation Passports**: Exports revision-verified JSON and print-ready PDF reproducibility passports detailing satisfied checks, trial outcomes, and unresolved gaps.

---

## Application Screenshots

### Workspace Dashboard & Multidisciplinary Catalogue

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/readme/overview-desktop.png" alt="LabTrace AI Overview Dashboard" width="100%" />
      <p align="center"><strong>Overview Dashboard</strong> — Displays active runs, documentation completeness metrics, discipline shortcuts, and recent verification logs.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/readme/experiments-desktop.png" alt="100 Multidisciplinary Experiment Catalogue" width="100%" />
      <p align="center"><strong>Experiment Catalogue</strong> — Searchable library of 100 scientific templates across 9 disciplines with governing equations and target tolerances.</p>
    </td>
  </tr>
</table>

### Experiment Workspace, Observation Matrix & Formula Rendering

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/readme/lab045-overview-desktop.png" alt="Individual Experiment Workspace with KaTeX Formula" width="100%" />
      <p align="center"><strong>Experiment Workspace (LAB-045)</strong> — Renders KaTeX governing equations, synthetic reference targets, tolerance bands, and independent run controls.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/readme/observation-matrix-chart.png" alt="Scientific Observation Matrix" width="100%" />
      <p align="center"><strong>Observation Matrix</strong> — Live deterministic classification of recorded trials into <em>Within reference</em>, <em>Discrepancy</em>, and <em>Missing reading</em>.</p>
    </td>
  </tr>
</table>

### Consent-Gated Hybrid AI & Cloud Inference

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/readme/cloud-consent-preview.png" alt="SHA-256 Cloud Consent Preview" width="100%" />
      <p align="center"><strong>Explicit Cloud Consent Preview</strong> — Displays the exact minimized count payload and SHA-256 request digest prior to single-use approval.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/readme/cloud-ai-response.png" alt="Live Gemini 3.5 Flash-Lite Cloud Response on Production" width="100%" />
      <p align="center"><strong>Live Cloud AI Synthesis (Production)</strong> — Genuine <code>gemini-3.5-flash-lite</code> response under Firebase App Check with human verification checklist.</p>
    </td>
  </tr>
</table>

### Evidence Integrity, Human Review & Scientific Comparison

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/readme/evidence-library.png" alt="Evidence Library" width="100%" />
      <p align="center"><strong>Evidence Library</strong> — Centralized, run-scoped browser for bench observation notes and instrument photographs with step linkage.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/readme/review-queue.png" alt="Human Review Queue" width="100%" />
      <p align="center"><strong>Review Queue</strong> — Structured audit table for confirming, correcting, or dismissing deterministic findings across all runs.</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/readme/compare-runs-gating.png" alt="Scientific Run Comparison Compatibility Gating" width="100%" />
      <p align="center"><strong>Scientific Run Comparison</strong> — Blocks cross-quantity arithmetic (e.g., <code>Ω</code> vs <code>W</code>) while preserving metadata and completeness audits.</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/readme/reports-desktop.png" alt="Reproducibility Passport Report" width="100%" />
      <p align="center"><strong>Reproducibility Passport</strong> — Revision-linked scientific documentation record with JSON and print/PDF export.</p>
    </td>
  </tr>
</table>

<details>
<summary>Responsive Mobile &amp; Tablet Interface</summary>

<br />

<table>
  <tr>
    <td width="60%" valign="top">
      <img src="docs/screenshots/production/tablet-768-workspace.png" alt="Tablet 768px Responsive Workspace" width="100%" />
      <p align="center"><strong>Tablet Viewport (768px)</strong> — Adaptive navigation and stacked trial evaluation cards.</p>
    </td>
    <td width="40%" valign="top">
      <img src="docs/screenshots/production/mobile-375-workspace.png" alt="Mobile 375px Responsive Workspace" width="100%" />
      <p align="center"><strong>Mobile Viewport (375px)</strong> — Single-column scientific workspace layout.</p>
    </td>
  </tr>
</table>

</details>

---

## Hybrid AI Architecture

LabTrace AI enforces strict separation between **private on-device inference** and **consent-gated cloud synthesis** using the Firebase AI Logic Web SDK.

```mermaid
flowchart TD
    subgraph Local["Browser-Local Execution (Zero Network egress for Raw Data)"]
        EVID["Private Laboratory Evidence<br/>(Bench Notes &amp; Instrument Photos)"] --> GATE_LOCAL["AI Gateway: ONLY_ON_DEVICE"]
        GATE_LOCAL -->|"window.ai / Prompt API Available"| NANO["Gemini Nano<br/>(On-Device Inference)"]
        GATE_LOCAL -->|"Model Unavailable"| FAIL_CLOSED["Fail-Closed Boundary<br/>(No Cloud Fallback)"]
    end

    subgraph Cloud["Consent-Gated Cloud Path (Minimized Counts Only)"]
        DET["Deterministic Engine<br/>(Derived Trial Counts)"] --> MIN["Minimized Cloud Payload<br/>(No Notes, Photos, or IDs)"]
        MIN --> CONSENT["Explicit Consent Gateway<br/>(Single-Use Approval)"]
        CONSENT --> DIGEST["SHA-256 Request Digest<br/>(Payload Binding)"]
        DIGEST --> APPCHECK["Firebase App Check<br/>(reCAPTCHA Enterprise)"]
        APPCHECK --> SDK_CLOUD["Firebase AI Logic SDK<br/>(ONLY_IN_CLOUD)"]
        SDK_CLOUD --> FLASH["Gemini 3.5 Flash-Lite<br/>(Cloud Synthesis)"]
    end

    NANO --> REVIEW["Human Review Queue"]
    FLASH --> REVIEW
```

| Execution Mode | Target Model | Input Scope | Privacy & Fallback Policy |
| :--- | :--- | :--- | :--- |
| `ONLY_ON_DEVICE` | Gemini Nano (Chrome Prompt API) | Bench notes & instrument photos | Strictly local; fails closed if unavailable — never falls back to cloud |
| `ONLY_IN_CLOUD` | Gemini 3.5 Flash-Lite | Minimized derived counts & labels | Requires explicit single-use SHA-256 consent & valid App Check token |
| `PREFER_ON_DEVICE` | Gemini Nano → Flash-Lite | Sanitized non-private inputs | Routes to cloud fallback only for authorized minimized payloads |

Example minimized payload transmitted during `LAB-045` cloud review (raw observations, notes, and photos are excluded):

```json
{
  "projectId": "labtrace-ai-6bd20",
  "model": "gemini-3.5-flash-lite",
  "content": "Write a short training-case documentation review from these derived counts only. Do not invent results, measurements or causes. Explain what should be checked by a human. This is a synthetic exercise, not scientific certification. {\"total\":3,\"within\":1,\"outside\":1,\"incomplete\":1,\"invalid\":0}"
}
```

---

## Scientific Verification Engine

### Overall System Architecture

```mermaid
flowchart LR
    UI["React 19 + TypeScript<br/>Frontend Workspace"] --> CALC["Deterministic Scientific<br/>Calculation Engine"]
    UI --> PROTO["Versioned Experimental<br/>Protocols"]
    UI --> EVIDM["Evidence Management<br/>(Notes &amp; Photos)"]
    CALC --> IDB[("IndexedDB Local Persistence<br/>11 Versioned Tables (Dexie)")]
    PROTO --> IDB
    EVIDM --> IDB
    IDB --> AIGW["Hybrid AI Inference<br/>Gateway"]
    AIGW --> REV["Human Review<br/>Workflows"]
    CALC --> REV
    REV --> PASS["Documentation Passports<br/>(JSON &amp; PDF Export)"]
```

### Scientific Workflow

```mermaid
flowchart LR
    S1["1. Experiment<br/>Selection"] --> S2["2. Trial<br/>Observations"]
    S2 --> S3["3. Deterministic<br/>Verification"]
    S3 --> S4["4. Evidence<br/>Attachment"]
    S4 --> S5["5. Hybrid AI<br/>Assistance"]
    S5 --> S6["6. Human<br/>Review"]
    S6 --> S7["7. Documentation<br/>Passport"]
```

- **Zero-Safe & Signed Arithmetic**: Supports valid `0` outcomes (such as `0 W` energy imbalance in `LAB-045`) and negative signed values without zero-substitution.
- **Missing-Value Discipline**: Blank or incomplete trial fields evaluate as `Incomplete` rather than coercing to `0`.
- **Protocol & Quantity Gating**: `compareScientificRuns` blocks numerical deltas across incompatible units, formulas, field schemas, assumptions, or divergent protocol versions.

---

## Multidisciplinary Experiment Catalogue

The built-in library spans **100 synthetic experiment templates** and **300 trial fixtures** across 9 laboratory disciplines, each with explicit input variables, SI/domain units, KaTeX formulas, and illustrative reference tolerances.

| Discipline | Templates | Representative Experiment |
| :--- | :---: | :--- |
| Physics & Optical Sciences | 18 | Michelson interferometer ($\lambda = 2000 \Delta x / N$) |
| Chemistry & Analytical Sciences | 17 | Beer-Lambert absorbance ($A = \varepsilon \cdot c \cdot l$) |
| Mechanical & Thermal Engineering | 10 | Heat exchanger energy imbalance ($\Delta \dot{Q} = 4184(m_h \Delta T_h - m_c \Delta T_c)$) |
| Signal Processing & Control Systems | 10 | Nyquist-Shannon sampling ($f_s \ge 2 f_{\max}$) |
| Environmental Engineering | 10 | Dissolved oxygen saturation ($\text{DO} / \text{DO}_{\text{sat}}$) |
| Biomedical Engineering & Instrumentation | 10 | ECG heart-rate error derivation ($60000 / \text{RR}$) |
| Metrology & Quality Assurance | 10 | Combined standard uncertainty ($u_c = \sqrt{u_A^2 + u_B^2 + u_C^2}$) |
| Electronics & Electrical Engineering | 8 | Ohm's law verification ($R = V / I$) |
| Materials Science & Characterization | 7 | Bragg's diffraction law ($\lambda = 2d \sin\theta$) |
| **Total** | **100** | **300 synthetic trial fixtures across 9 disciplines** |

---

## Research Workspace Modules

| Module | Route | Responsibility |
| :--- | :--- | :--- |
| **Overview** | `/overview` | Workspace summary metrics, active run status, and discipline shortcuts |
| **Experiments** | `/experiments` | 100-template catalogue, independent `+ New Run` management, and trial matrices |
| **Protocols** | `/protocols` | Versioned experimental methods, requirement steps (`S1`–`S4`), and tolerances |
| **Evidence Library** | `/evidence` | Run-scoped bench notes, instrument photos, search filters, and downloads |
| **Review Queue** | `/review` | Human audit workflow (`Open`, `Confirmed`, `Corrected`, `Dismissed`) |
| **Compare Runs** | `/compare` | Cross-run compatibility gating and deterministic descriptive deltas |
| **Reports** | `/reports` | Revision-verified reproducibility passports with JSON and print/PDF export |
| **Settings** | `/settings` | Hybrid AI readiness, privacy policy controls, verification log, and workspace backups |

---

## Privacy and Security Architecture

- **Fail-Closed Local AI**: Private bench notes and instrument photos are routed exclusively to `ONLY_ON_DEVICE`. If Chrome's Prompt API is unavailable, execution halts without network egress.
- **Cryptographic Single-Use Consent**: Outbound cloud requests serialize the exact payload, compute a Web Crypto **SHA-256 digest**, display both to the user, and consume the consent grant after a single transmission.
- **Firebase App Check**: Production cloud calls require valid reCAPTCHA Enterprise attestation tokens (`labtrace-ai-6bd20`).
- **Fail-Closed Persistence Migration**: Legacy draft migrations validate trial structures before advancing `schemaVersion: 2`; corrupt drafts are preserved under `labtrace.recovery.*` without silent data loss.

---

## Technology Stack

| Layer | Technologies |
| :--- | :--- |
| **Frontend** | React 19, TypeScript (Strict), Vite 6, React Router 7 |
| **Hybrid AI** | Firebase AI Logic Web SDK, Gemini Nano (Chrome Prompt API), Gemini 3.5 Flash-Lite |
| **Cloud Attestation** | Firebase App Check, reCAPTCHA Enterprise |
| **Local Persistence** | IndexedDB, Dexie.js v4 (11 versioned tables), Zod |
| **Cryptography & Integrity** | Web Crypto API (SHA-256), single-use consent grants, saved revision hashes |
| **Scientific Rendering** | KaTeX, Custom SVG Charts, Lucide Icons |
| **Testing & CI** | Vitest, React Testing Library, `fake-indexeddb`, GitHub Actions |
| **Hosting** | Firebase Hosting |

---

## Repository Structure

```text
project---1/
├── docs/                           # Technical audits, architecture docs, and README screenshots
│   └── screenshots/readme/         # Production screenshots showcased in README
├── phase1-firebase-harness/        # Standalone diagnostic harness for App Check & hybrid inference
├── public/                         # Static assets (favicon.svg, sample instrument images)
├── scripts/                        # Release preflight validation scripts (check-release.mjs)
├── src/
│   ├── components/                 # Layout, scientific formulas (KaTeX), charts, feedback UI
│   ├── domain/                     # Core types, Zod schemas, deterministic rules, run comparison
│   ├── features/                   # 100-experiment catalogue, reproducibility passports, revisions
│   ├── pages/                      # 8 integrated workspace pages + landing & setup views
│   ├── services/
│   │   ├── ai/                     # Hybrid AI gateway, consent gate, digest binding
│   │   └── persistence/            # Dexie v4 database (11 tables), adapter, fail-closed migration
│   ├── state/                      # WorkspaceContext (explicit createCaseRun / updateCaseRun)
│   └── tests/                      # 18 Vitest suites (243 unit, integration, and UI tests)
├── LICENSE                         # Complete Apache License, Version 2.0
└── package.json                    # Scripts, dependencies, and build configuration
```

---

## Installation and Configuration

### Prerequisites

- **Node.js 22+** and **npm**
- **Google Chrome** (desktop Chrome for Prompt API / Gemini Nano evaluation)

### Local Setup

```bash
git clone https://github.com/rohilgirish/Project--1.git
cd Project--1
npm ci
npm run dev
```

Vite serves the application locally (default `http://localhost:3000`).

### Environment Configuration (Optional Cloud AI)

To enable Firebase Cloud AI locally:

1. Copy `.env.example` to `.env.local`.
2. Populate your Firebase Web App credentials (`VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_APP_ID`, `VITE_FIREBASE_RECAPTCHA_KEY`) and set `VITE_FIREBASE_CLOUD_MODEL=gemini-3.5-flash-lite`.
3. For localhost App Check testing, register a debug token in Firebase Console and never commit `.env.local` or debug tokens.

---

## Testing Instructions

Run the complete local verification pipeline:

```bash
# 1. Strict TypeScript type checking
npm run typecheck

# 2. Full Vitest unit, persistence, security, and component regression suite
npm test

# 3. Production build
npm run build

# 4. Release preflight unit tests & production bundle configuration check
node --test scripts/check-release.test.mjs
node scripts/check-release.mjs
```

---

## Deployment

Production hosting is deployed to Firebase Hosting (`labtrace-ai-6bd20`):

```bash
npm run build
node scripts/check-release.mjs
npx firebase-tools deploy --only hosting --project labtrace-ai-6bd20
```

See [docs/deployment-and-release.md](docs/deployment-and-release.md) for environment configuration and release checklists.

---

## Verification Results

- **Automated Test Gate**: **18 test files passed, 243 tests passed** (`npm test`), covering deterministic scientific math, Zod schemas, IndexedDB persistence hardening, fail-closed migrations, AI gateway security, multidisciplinary workflows, and component interaction regressions.
- **TypeScript & Build**: `tsc --noEmit` and `vite build` pass with zero errors (2,288 modules transformed).
- **Release Preflight**: `scripts/check-release.mjs` and `scripts/check-release.test.mjs` pass (5/5 checks).
- **Production Cloud AI**: Verified live on `https://labtrace-ai-6bd20.web.app/experiments/LAB-045` using `gemini-3.5-flash-lite` under Firebase App Check and single-use SHA-256 consent.
- **On-Device AI Boundary**: Verified fail-closed behavior when Chrome's on-device Prompt API is unavailable, reporting status honestly with zero cloud fallback.

---

## Known Limitations

- **Synthetic Teaching Fixtures**: The 100 experiment templates and 300 trial records are synthetic educational exercises, not empirical data from physical bench runs. Biomedical cases are non-clinical examples.
- **On-Device Model Eligibility**: Gemini Nano requires eligible desktop hardware, supported Chrome flags, and downloaded model weights. Availability cannot be guaranteed across all client browsers.
- **Browser-Local Storage**: IndexedDB and `localStorage` are unencrypted and origin-specific; users should export JSON backups via Settings before clearing browser data.
- **Network Dependency for Cold Reload**: Deterministic math and persistence run locally once loaded, but offline cold reloads are not guaranteed without a service worker cache.
- **Human Verification Required**: Documentation completeness scores and AI narratives assist review; they do not certify experimental accuracy or scientific reproducibility.

---

## Future Development

- Optional encrypted workspace backup export/import with user-supplied passphrases.
- Service worker caching for full offline laboratory field use.
- Multi-reviewer digital signatures on exported reproducibility passports.
- Expanded unit-conversion helpers for compatible physical quantities within the same dimensional family.

---

## License

Licensed under the [Apache License, Version 2.0](LICENSE).

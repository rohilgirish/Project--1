<div align="center">

# LabTrace AI

### Every experiment tells a story. Make it traceable.

Local-first scientific documentation, deterministic verification and responsible hybrid AI.

**Google #BuildHybridAI 2026**

[Live application](https://labtrace-ai-6bd20.web.app) · [Try LAB-045](https://labtrace-ai-6bd20.web.app/experiments/LAB-045) · [Judge quick start](#judge-quick-start) · [License](LICENSE)

[![CI](https://github.com/rohilgirish/Project--1/actions/workflows/ci.yml/badge.svg)](https://github.com/rohilgirish/Project--1/actions)
[![License](https://img.shields.io/badge/License-Apache--2.0-blue)](LICENSE)

</div>

![LabTrace landing page](docs/screenshots/after-landing.jpg)

## Why LabTrace?

Missing observations, inconsistent measurements and fragmented laboratory records undermine research documentation. AI can assist qualitative review, but should not replace scientific calculations or silently send private evidence to a cloud service.

LabTrace combines explicit mathematical models, browser-local records, Gemini Nano and consent-gated Gemini cloud synthesis. Researchers retain control of evidence and review decisions.

| 100 | 9 | 300 | 8 |
| ---: | ---: | ---: | ---: |
| Synthetic experiment templates | Scientific disciplines | Synthetic trial fixtures | Workspace modules |

## Judge quick start

No application login is required. Use desktop Chrome for the AI demonstration.

1. Open the [hosted application](https://labtrace-ai-6bd20.web.app) and enter the research workspace.
2. Visit [LAB-045 — Heat exchanger energy imbalance](https://labtrace-ai-6bd20.web.app/experiments/LAB-045).
3. Open **Observations**. Initial synthetic trials produce 0 W (within the illustrative tolerance), 2092 W (outside), and an incomplete result. Edit a reading to see the deterministic calculation update.
4. Select **Save to Workspace Run**, then use **+ New Run** to create a separate record.
5. Open **Evidence & Notes** and optionally attach a synthetic instrument photograph.
6. In **AI Review**, initialize Gemini Nano if supported, run local review and inspect the actual inference-source indicator.
7. Prepare the cloud summary, inspect the outbound request and SHA-256 digest, approve single-use consent and generate the cloud response.
8. Explore the Evidence Library, Review Queue, Compare Runs and Reports.

Gemini Nano availability depends on Chrome, device eligibility and model download status. If unavailable, local review fails closed rather than silently sending private evidence to the cloud. Cloud inference needs connectivity and valid App Check attestation. Consult [System Readiness](https://labtrace-ai-6bd20.web.app/setup) and the [official Firebase hybrid inference setup guide](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started).

## Hybrid AI architecture

```mermaid
flowchart TD
    A[Observations and evidence] --> B[Deterministic scientific engine]
    A --> C[IndexedDB workspace]
    C --> D[Private notes and photographs]
    D --> E[Firebase AI Logic: ONLY_ON_DEVICE]
    E --> F[Gemini Nano]
    B --> G[Minimized derived counts]
    G --> H[Exact request preview and single-use consent]
    H --> I[Firebase App Check]
    I --> J[Firebase AI Logic: ONLY_IN_CLOUD]
    J --> K[Gemini 3.5 Flash-Lite]
    F --> L[Human review]
    K --> L
    B --> M[Documentation passport]
    L --> M
```

| Execution mode | Purpose | Privacy boundary |
| --- | --- | --- |
| `ONLY_ON_DEVICE` | Semantic review of notes and photographs | Gemini Nano; fails closed if unavailable |
| `ONLY_IN_CLOUD` | Documentation synthesis | Gemini 3.5 Flash-Lite; minimized request, explicit consent and App Check |
| `PREFER_ON_DEVICE` | Local-preferred inference implemented in the gateway | Cloud fallback requires authorized minimized inputs |

The Firebase AI Logic SDK initializes the device model and returns inference-source metadata. The gateway checks the actual source rather than assuming it from the requested execution mode.

For the catalogue cloud summary, the derived scientific context can be:

```json
{"total":3,"within":1,"outside":1,"incomplete":1,"invalid":0}
```

The full outbound request also contains task instructions and model configuration. Report summaries use allowlisted counts and quantity labels. Raw photographs, bench notes and individual measurements are excluded from these cloud summary workflows by design.

## Scientific verification

The deterministic engine classifies observations as within reference tolerance, outside reference tolerance, incomplete or invalid. AI assists interpretation and documentation; it does not perform or approve the scientific calculations.

For LAB-045, the illustrative heat exchanger calculation is:

```text
Energy imbalance (W) = 4184 × (m_hot × ΔT_hot − m_cold × ΔT_cold)
```

The reference is 0 W. The tolerance is illustrative, not an instrument-certified acceptance limit. Missing readings are not interpreted as zero.

![Experiment workspace](docs/screenshots/after-lab-case.jpg)

## Integrated research workspace

| Module | Purpose |
| --- | --- |
| [Overview](https://labtrace-ai-6bd20.web.app/overview) | Workspace metrics and discipline shortcuts |
| [Experiments](https://labtrace-ai-6bd20.web.app/experiments) | Catalogue, independent runs and observation matrices |
| [Protocols](https://labtrace-ai-6bd20.web.app/protocols) | Versioned experimental methods |
| [Evidence Library](https://labtrace-ai-6bd20.web.app/evidence) | Run-linked notes, photographs and downloads |
| [Review Queue](https://labtrace-ai-6bd20.web.app/review) | Findings and human review transitions |
| [Compare Runs](https://labtrace-ai-6bd20.web.app/compare) | Scientific compatibility and descriptive comparison |
| [Reports](https://labtrace-ai-6bd20.web.app/reports) | Revision-linked documentation passports and export |
| [Settings](https://labtrace-ai-6bd20.web.app/settings) | Diagnostics, local backups and restoration |

![Experiment library](docs/screenshots/after-experiments.jpg)

<details>
<summary>More interface screenshots</summary>

![Dashboard](docs/screenshots/after-overview.jpg)

![Reports](docs/screenshots/after-reports.jpg)

These repository screenshots illustrate the interface; they are not independent evidence of live inference.

</details>

### Catalogue coverage

| Discipline | Templates |
| --- | ---: |
| Physics & Optical Sciences | 18 |
| Chemistry & Analytical Sciences | 17 |
| Electronics & Electrical Engineering | 8 |
| Materials Science & Characterization | 7 |
| Mechanical & Thermal Engineering | 10 |
| Signal Processing & Control Systems | 10 |
| Environmental Engineering | 10 |
| Biomedical Engineering & Instrumentation | 10 |
| Metrology & Quality Assurance | 10 |
| **Total** | **100** |

Each case includes explicit input fields, units, formulas, synthetic references and three sample trials. See the [scientific catalogue audit](docs/scientific-catalogue-audit.md) and [library documentation](docs/multidisciplinary-library.md).

## Technology stack

| Layer | Implementation |
| --- | --- |
| Web | React 19, TypeScript, Vite, React Router |
| Hybrid AI | Firebase AI Logic Web SDK, Gemini Nano, Chrome Prompt API, Gemini 3.5 Flash-Lite |
| Cloud protection | Firebase App Check, reCAPTCHA Enterprise |
| Local storage | IndexedDB, Dexie.js, Zod |
| Integrity | SHA-256, Web Crypto, request-bound consent, saved revisions |
| Scientific UI | KaTeX, SVG, CSS, Lucide |
| Testing | Vitest, Testing Library, fake-indexeddb, GitHub Actions |
| Deployment | Firebase Hosting |

### Repository map

| Path | Responsibility |
| --- | --- |
| [src/pages](src/pages) | Workspace interfaces |
| [src/features/labCatalog](src/features/labCatalog) | Catalogue and case evaluation |
| [src/domain](src/domain) | Scientific calculations, models and validation |
| [src/services/ai](src/services/ai) | Hybrid AI gateway and privacy checks |
| [src/services/persistence](src/services/persistence) | Storage and migration |
| [src/features/reports](src/features/reports) | Passports and revision verification |
| [src/tests](src/tests) | Automated tests |
| [phase1-firebase-harness](phase1-firebase-harness) | Isolated hybrid inference verification harness |
| [docs](docs) | Technical documentation and audit evidence |

## Run locally

Use Node.js 22 and npm.

```bash
git clone https://github.com/rohilgirish/Project--1.git
cd Project--1
npm ci
npm run dev
```

Open the URL printed by Vite (normally http://localhost:3000).

For AI-enabled development, copy [.env.example](.env.example) to `.env.local` and configure your own Firebase web app, AI Logic and App Check. Use registered debug tokens only for local development; never commit them or use the debug provider in production. Consult [official Firebase documentation](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started) for current Chrome requirements rather than bypassing hardware eligibility.

### Quality checks

```bash
npm run typecheck
npm test
npm run build
node --test scripts/check-release.test.mjs
# With the intended production configuration:
node scripts/check-release.mjs
```

The merged application release [PR #12](https://github.com/rohilgirish/Project--1/pull/12) reported **243 passing tests across 18 test files**. Both [application CI](https://github.com/rohilgirish/Project--1/actions/runs/46427826543) and [release preflight CI](https://github.com/rohilgirish/Project--1/actions/runs/46427826643) passed on the merged application commit.

See the [deployment guide](docs/deployment-and-release.md) for configuration and release checks.

## Verification scope and limitations

- The catalogue contains synthetic teaching cases, not results from 100 physical experiments.
- Genuine cloud inference was reported on production. Local inference was demonstrated during development; final hosted local inference must be verified on an eligible Chrome device.
- Browser-local storage is unencrypted and origin-specific. Use synthetic data for evaluation and export backups before clearing browser data.
- Local computation works after the page has loaded; offline cold reload is not guaranteed (no service-worker shell cache).
- AI recommendations require human verification. Documentation completeness does not certify experimental accuracy or reproducibility.
- Biomedical cases are synthetic, nonclinical educational examples.
- Automated tests and App Check do not constitute a comprehensive security audit.

## References and license

- [Firebase AI Logic hybrid inference](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started)
- [Virtual Labs](https://www.vlab.co.in/)
- [NIST Engineering Statistics Handbook](https://www.itl.nist.gov/div898/handbook/)

References provide technical and educational context, not institutional endorsements.

Licensed under the [Apache License, Version 2.0](LICENSE).

---

<div align="center">

**Better documented experiments. More accountable research. Responsible hybrid AI.**

[Open LabTrace AI](https://labtrace-ai-6bd20.web.app)

</div>

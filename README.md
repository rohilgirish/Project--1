# LabTrace AI — Scientific Experiment Verification and Research Integrity Workspace

> **From experimental evidence to traceable scientific insights.**  
> Built for the Google #BuildHybridAI Hackathon 2026.  
> License: Apache-2.0

---

## 1. Executive Summary & Vision

**LabTrace AI** is an offline-first, multidisciplinary experimental documentation and AI-assisted verification platform designed for university laboratories and research integrity environments.

Modern scientific education and bench research suffer from documentation opacity, undetected arithmetic discrepancies, ambiguous observational notes, and privacy risks when student or bench data is transmitted to cloud AI. LabTrace AI bridges this gap by combining **100% reproducible deterministic mathematical models** across 9 scientific disciplines with a **zero-leak hybrid AI architecture**.

Private bench data, photographs, and observational notes remain strictly on-device in `ONLY_ON_DEVICE` mode via Chrome's Built-in AI Prompt API (Gemini Nano). Cloud inference (`ONLY_IN_CLOUD`) is strictly consent-gated, bound to canonical cryptographic payload digests, and powered by **Firebase AI Logic SDK** with **Gemini 3.5 Flash Lite** under **Firebase App Check** (reCAPTCHA Enterprise) attestation.

---

## 2. Multidisciplinary Experiment Library (100 Standardized Cases)

LabTrace AI features a comprehensive catalogue of **100 multidisciplinary synthetic experimental cases** comprising **300 synthetic sample trials** across **9 core scientific disciplines**:

1. **Physics & Optical Sciences (18 cases)**: Michelson interferometer wavelength (`LAB-031`), diffraction grating wavelength (`LAB-004`), converging lens focal length (`LAB-003`), Snell's law refractive index (`LAB-005`), Brewster angle polarization, Fabry-Pérot etalon spacing, and optical bench alignment.
2. **Chemistry & Analytical Sciences (17 cases)**: Chromatographic peak resolution (`LAB-072`), Beer-Lambert absorbance molar absorptivity (`LAB-019`), Henderson-Hasselbalch buffer pH (`LAB-020`), conductometric titration equivalence point, gas chromatography retention index, and spectroscopic calibration.
3. **Mechanical & Thermal Engineering (10 cases)**: Heat exchanger energy imbalance (`LAB-045`), thermal conductivity Fourier law (`LAB-041`), pipe head loss Darcy-Weisbach friction, Reynolds number flow regime transition, and tensile specimen Young's modulus.
4. **Signal Processing & Control Systems (10 cases)**: Second-order underdamped overshoot step response (`LAB-051`), RC low-pass cut-off frequency, operational amplifier closed-loop inverting gain, and discrete Fourier transform spectral peak resolution.
5. **Environmental Engineering (10 cases)**: Biochemical Oxygen Demand 5-day depletion (`LAB-061`), chemical oxygen demand oxidation, total suspended solids gravimetric filtration, and water hardness complexometric titration.
6. **Biomedical Engineering & Instrumentation (10 cases)**: Simulated ECG R–R timing and instantaneous heart rate (`LAB-081`), nonclinical pulse oximetry photoplethysmography ratio-of-ratios, differential instrumentation amplifier common-mode rejection, and blood pressure transducer static calibration *(All biomedical cases are strictly synthetic and nonclinical)*.
7. **Metrology & Quality Assurance (10 cases)**: Combined standard uncertainty root-sum-of-squares (`LAB-095`), two-instrument normalized error En-number (`LAB-100`), gauge repeatability and reproducibility variance component ratio, and micrometer zero-offset correction.
8. **Electronics & Electrical Engineering (8 cases)**: Wheatstone bridge unknown resistance balance (`LAB-011`), Thévenin equivalent resistance, BJT common-emitter current gain, and oscilloscope frequency calibration.
9. **Materials Science & Characterization (7 cases)**: Bragg law X-ray diffraction lattice spacing (`LAB-027`), Vickers microhardness diamond pyramid number (`LAB-028`), Hall coefficient majority carrier concentration, and semiconductor bandgap temperature dependence.

Every case includes:
- Stable `LAB-001` through `LAB-100` identifiers.
- Explicit measurement quantities, dimensional units, and calculation formulas.
- Independent synthetic reference values and tolerance thresholds (relative % or absolute).
- Valid baseline observation, intentionally altered discrepancy observation, and missing input observation.
- Documented teaching-lab curriculum references.

---

## 3. Core Architecture Pillars

```
+----------------------------------------------------------------------------------------------------+
|                                    LABTRACE AI CLIENT RUNTIME                                      |
|                                                                                                    |
|   +------------------------------------+             +-----------------------------------------+   |
|   |   100-Case Multidisciplinary Lib   |             |        Workspace Research Records       |   |
|   |  - 9 scientific disciplines        |             |  - 11 IndexedDB Dexie tables (v4)       |   |
|   |  - Deterministic math calculation  |             |  - Immutable versioned revisions        |   |
|   |  - Editable observations & notes   |             |  - Strict Reproducibility Passports     |   |
|   +------------------------------------+             +-----------------------------------------+   |
|                     |                                                     |                        |
|                     v                                                     v                        |
|   +--------------------------------------------------------------------------------------------+   |
|   |                                  ZERO-LEAK AI GATEWAY                                      |   |
|   |                                                                                            |   |
|   |   [ONLY_ON_DEVICE]                              [ONLY_IN_CLOUD]                            |   |
|   |   • Sensitive photographs                       • Minimized derived counts only            |   |
|   |   • Private raw bench records                   • Gated by explicit single-use grant       |   |
|   |   • Chrome Prompt API (Gemini Nano)             • Canonical SHA-256 digest preview         |   |
|   |   • Fails closed if unavailable                 • Firebase AI Logic SDK + Gemini 3.5 Flash Lite |   |
|   |   • 0 network calls                             • Protected by Firebase App Check          |   |
|   +--------------------------------------------------------------------------------------------+   |
+----------------------------------------------------------------------------------------------------+
```

### Deterministic Scientific Calculation vs. Semantic AI Roles
To prevent hallucinated numbers from compromising experimental veracity, LabTrace enforces a strict functional separation:
- **Deterministic Math Engine**: All numerical formulas, unit conversions, ratio calculations, and tolerance evaluations execute in local, deterministic TypeScript without model hallucination.
- **Semantic AI Role**: On-device AI assists exclusively with qualitative tasks:
  1. Interpreting visible instrument displays in uploaded bench photographs.
  2. Reviewing ambiguous observational bench notes.
  3. Identifying conflicting measurement units or transcription errors.
  4. Detecting missing calibration metadata or incorrect instrument settings.
  5. Explaining unresolved protocol inconsistencies and suggesting human verification actions.
- **Human-in-the-Loop Oversight**: AI recommendations never automatically approve or modify measurements. They are flagged as recommendations for researcher review.

---

## 4. Privacy & Hybrid AI Enforcement

1. **`ONLY_ON_DEVICE` Mode**:
   - Initialized via Firebase AI Logic SDK `initializeDeviceModel()` targeting Chrome Built-in AI (`window.ai.languageModel` / `window.LanguageModel`).
   - If on-device Gemini Nano is not available, the gateway **strictly fails closed** with an honest `unavailable` status. Private observations and photographs are never diverted to the cloud.
2. **`ONLY_IN_CLOUD` Mode**:
   - Powered by **Firebase AI Logic SDK** with **Gemini 3.5 Flash Lite** (`gemini-3.5-flash-lite`).
   - Requires explicit, single-use user consent via a modal displaying the exact serialized outgoing prompt and canonical SHA-256 cryptographic digest.
   - Restricts payload to minimized summary counts (e.g. `{ total: 3, within: 2, outside: 1, incomplete: 0 }`). Bench notes, raw measurements, instrument photos, and student identities are never included.
   - Enforces **Firebase App Check** attestation (reCAPTCHA Enterprise on production, Debug Provider on localhost) before any cloud call is permitted.
3. **Inference-Source Attribution**:
   - The runtime records actual `inferenceSource` (`on_device` vs. `in_cloud`) returned directly by the SDK response metadata. The source is never inferred or assumed.

---

## 5. Approved Design System & Visual Identity

The interface maintains the approved scientific editorial visual identity:
- **Warm Off-White Paper Palette**: `--paper: #F6F5F0`, `--surface: #FFFEFA`, `--ink: #232A24`, `--line: #DEDFD6`
- **Forest Green Accents**: `--green: #345B45`, `--green-dark: #244334`, `--selected: #E8EDE4`
- **Editorial Typography**: Source Serif 4 (headings), IBM Plex Sans (interface body), IBM Plex Mono (scientific tables and measurements).
- **Geometry**: Compact data tables, 224px sidebar, 59px topbar, 5px rounded radii, zero distracting animations or fluorescent gradients.

---

## 6. Verification & Quality Gates

The complete engineering pipeline has been rigorously validated:
- **Type Checking**: `npm run typecheck` (`tsc --noEmit`) passes with **0 errors**.
- **Automated Test Suite**: `npm test` executes **222 passing unit, integration, and security tests** across 15 test suites.
- **Production Compilation**: `npm run build` succeeds in ~6 seconds with gzip-optimized chunks.
- **Security Release Audit**: `node scripts/check-release.mjs` verifies zero exposed debug tokens or live secrets.

---

## 7. Getting Started

### Local Setup
```bash
git clone https://github.com/rohilgirish/Project--1.git
cd Project--1
npm install
npm run dev
# Starts local Vite server at http://localhost:3000
```

### Running Tests & Preflight
```bash
npm test
npm run typecheck
npm run build
node scripts/check-release.mjs
```

### Deploying to Firebase Hosting
```bash
npx firebase-tools deploy --only hosting --project labtrace-ai-6bd20
```

---

## 8. Research References & Curricula Links

LabTrace AI references publicly accessible laboratory teaching curricula and metrological standards:
- [Virtual Labs (Ministry of Education, Govt. of India)](https://www.vlab.co.in/)
- [Virtual Labs Physical Sciences Curricula](https://exp.vlab.co.in/)
- [NIST Engineering Statistics Handbook — Measurement Process Characterization](https://www.itl.nist.gov/div898/handbook/mpc/mpc_d.htm)
- [Firebase AI Logic Web SDK Documentation](https://firebase.google.com/docs/ai-logic/hybrid/web/get-started)
- [Firebase AI Logic Configuration Options](https://firebase.google.com/docs/ai-logic/hybrid/web/configuration-options)
- [WICHE NANSLO Survey of Chemistry Lab Manual](https://www.wiche.edu/wp-content/uploads/2019/01/NANSLO_Survey_of_Chemistry_Lab_Manual_2016.pdf)
- [Kirk T. McDonald Physics Examples (Princeton University)](https://kirkmcd.princeton.edu/examples/)

*(Note: References are provided for curriculum context. LabTrace AI is an independent academic project and does not claim institutional partnerships or endorsements.)*

---

## 9. Disclaimers

1. `LanguageModel.availability()` returns `available`, `downloadable`, `downloading`, or `unavailable`. Device eligibility depends on supported Chrome flags and hardware compatibility.
2. Local browser storage (IndexedDB and localStorage) is unencrypted; do not enter confidential clinical or classified research data.
3. Documentation completeness scores verify protocol compliance; they do not certify that an experiment was performed correctly or is empirically reproducible.
4. All biomedical scenarios are synthetic teaching exercises and are not intended for clinical diagnostic use.

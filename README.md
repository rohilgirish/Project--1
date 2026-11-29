# labtrace. — Experimental Records & Evidence Intelligence (v2.0)

> **EXPERIMENTAL INTEGRITY** · Private, Offline-First Scientific Reproducibility Intelligence  
> Built for the Google #BuildHybridAI Hackathon 2026.

---

## Architecture Overview

LabTrace AI is a scientific documentation and experimental evidence intelligence application built with **React 19**, **TypeScript** (strict mode), and **Vite 6**. It combines deterministic local physics validation with a zero-leak hybrid AI routing architecture.

### Core Architecture Pillars

1. **Deterministic Scientific Core**:
   - Live Ohm's Law verification ($R = 1000 \cdot V / I$) with strict mathematical bounds ($V \in [-1000, 1000]$ V, $I \in [-100000, 100000]$ mA).
   - Division-by-zero protection ($I = 0 \implies \text{null}$).
   - Rule checks:
     - **S1 (Nominal Resistor)**: Validates nominal resistance against measured values ($|R - R_{\text{nom}}| / R_{\text{nom}} \le 10\%$).
     - **S2 (Instrument Configuration)**: Ensures multimeter and source settings are documented.
     - **S3 (Required Trials)**: Enforces completion of all protocol-mandated trials.
     - **S4 (Supporting Evidence)**: Verifies presence of bench photos or notes.
   - Documentation completeness score ($\text{Coverage} \in [0, 100]\%$) — explicitly decoupled from scientific reproducibility.

2. **Zero-Leak AI Gateway**:
   - Strict client-side privacy boundaries:
     - `ONLY_ON_DEVICE`: Strictly local inference via Gemini Nano (`window.ai` / Chrome Built-in Prompt API).
     - `PREFER_ON_DEVICE`: Local execution with fallback only upon explicit user consent.
     - `ONLY_IN_CLOUD`: Firebase AI Logic + Gemini 2.5 Flash cloud execution, gated by Firebase App Check (reCAPTCHA Enterprise).
   - Sanitized payloads: Zero client-side tokens, keys, or private bench credentials in cloud payloads.

3. **100% Visual Fidelity to Approved Reference**:
   - Preserves design tokens from `reference/approved-frontend/styles.css`:
     - `--paper: #F6F5F0`, `--surface: #FFFEFA`, `--ink: #232A24`, `--muted: #606B63`, `--line: #DEDFD6`
     - `--green: #345B45`, `--green-dark: #244334`, `--selected: #E8EDE4`, `--warn: #925B22`, `--warn-bg: #F9F0DF`
     - `--error: #A33D37`, `--error-bg: #F9E9E6`, `--blue: #365D75`, `--radius: 5px`
     - Layout geometry: Sidebar width `224px`, Topbar height `59px`, Review aside `340px`
   - Typography: Source Serif 4 (headings), IBM Plex Sans (interface body), IBM Plex Mono (tabular measurements).

---

## Verification & Status

### Ralph Loop Verification Gate
- **Type Check**: Strict TypeScript (`tsc --noEmit`) passes with **0 errors**.
- **Unit & Component Tests**: 22 / 22 tests passing across 6 test suites via Vitest (`npm test`).
- **Production Build**: Production asset compilation (`npm run build`) builds cleanly in ~10 seconds.
- **Security & Secret Audit**: 0 leaked credentials, 0 exposed debug tokens in production bundles and archives.
- **Multi-Viewport Browser Verification**: Verified via `chrome-devtools-mcp` across Desktop (1440×900), Tablet (768×1024), and Mobile (375×812).

### Active Release Blockers (Phase 1C Integrity)
> [!IMPORTANT]
> - `T03`, `T04`, `T05`, `T06`, and `T09` remain **BLOCKED**.
> - Local on-device Gemini Nano inference is blocked in the host browser environment.
> - The hybrid AI system is **NOT** marked as fully verified until genuine on-device execution is achieved.
> - Successful cloud fallback does not establish on-device capability.

---

## Getting Started

### Prerequisites
- Node.js 18+ (tested on Node.js 20+)
- Google Chrome 131+ (for experimental on-device Built-in AI APIs)

### Installation
```bash
npm install
```

### Local Development Server
```bash
npm run dev
# Starts Vite development server at http://localhost:3000
```

### Running Test Suite
```bash
npm test
# Executes 22 unit & component test assertions
```

### Type Checking
```bash
npm run typecheck
```

### Production Build
```bash
npm run build
```

---

## Mandatory Disclaimers
1. `LanguageModel.availability()` returns `available`, `downloadable`, `downloading`, or `unavailable`.
2. Hardware eligibility is not guaranteed by total RAM or shared GPU memory alone.
3. IndexedDB/localStorage does not provide application-level encryption.
4. Client-side append-only audit history is not tamper-proof.
5. Documentation completeness is not proof of scientific reproducibility.
6. GUM uncertainty and thermal drift are optional extensions; baseline is exact Ohm's Law.
7. Successful cloud fallback does not establish successful on-device inference.

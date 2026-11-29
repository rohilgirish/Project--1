# LabTrace AI — Architecture Decision Records (ADRs)

This document records the foundational architectural and design decisions for LabTrace AI, established in Phase 0 and adhering to the authoritative **LabTrace AI Phased Antigravity Specification V2.0**.

---

## ADR-001: Core Architecture & Technology Stack

- **Date**: 2026-11-29
- **Status**: Accepted
- **Context**: The project is a web-based scientific reproducibility and experimental evidence intelligence application for the Google #BuildHybridAI Hackathon 2026. The initial prototype is an imperative HTML/CSS/JavaScript application storing data in `localStorage`.
- **Decision**:
  - **Framework**: React 19 with TypeScript and Vite.
  - **Data Validation**: Zod runtime schema validation for all entities, inputs, and model outputs.
  - **Client Storage**: Dexie.js (IndexedDB wrapper) for structured entities and raw evidence binary blobs.
  - **Routing**: React Router (or lightweight hash-based routing with deep URL linking).
  - **AI Engine**: Firebase AI Logic Web JS SDK (`firebase/ai`) with Google AI backend.
  - **Security / Attestation**: Firebase App Check (reCAPTCHA Enterprise for web production; debug tokens for local test harnesses).
  - **No Backend Service**: P0 requires no bespoke Node/Python backend. All computation runs client-side (local Gemini Nano on Chrome desktop) or directly via Firebase SDK to Google AI.
- **Consequences**:
  - Eliminates server maintenance and deployment overhead.
  - Guarantees fast local response times and offline operability.
  - Requires strict client-side secret hygiene and App Check configuration.

---

## ADR-002: Visual Identity & Design System Lock

- **Date**: 2026-11-29
- **Status**: Accepted
- **Context**: Specification V2.0 explicitly establishes an approved visual baseline superseding earlier V1.0 mockups. The approved design replaces generic navy/teal dashboards with a warm, document-first laboratory research workspace.
- **Decision**:
  - **Color Tokens**:
    - Canvas / Surface: `#F6F5F0` / `#FFFEFA`
    - Sidebar / Rule: `#EFEEE7` / `#DEDFD6`
    - Ink / Muted Text: `#232A24` / `#606B63`
    - Primary / Dark / Selected: `#345B45` / `#244334` / `#E8EDE4`
    - Warning: `#925B22` / Background: `#F9F0DF`
    - Error: `#A33D37` / Background: `#F9E9E6`
    - Technical Cloud Indicator: `#365D75`
  - **Typography**:
    - Titles & Headers: `Source Serif 4`
    - UI & Body Text: `IBM Plex Sans`
    - IDs, Numbers, Units, Scientific Code: `IBM Plex Mono`
  - **Layout Geometry**:
    - 224px sticky sidebar, 59px top navigation bar.
    - 5px border radius on cards, buttons, and inputs; 1px subtle rules.
    - Compact, line-separated scientific tables; no card grids everywhere.
    - Zero decorative gradients, glassmorphism, floating emoji/sparkles, or hover bounces.
  - **Brand & Copy**:
    - Wordmark: `labtrace.`
    - Subtitle: `EXPERIMENTAL INTEGRITY`
    - Tagline: `Scientific reproducibility & experimental evidence intelligence` / `Every experiment should be reproducible.`
- **Consequences**:
  - The approved look and feel is preserved identically across the React port.
  - UI libraries (Material UI, Tailwind components, Chakra, Bootstrap) are strictly prohibited from altering or overriding the token system.

---

## ADR-003: Privacy-Preserving Hybrid AI Routing Policy & Three Distinct Workflows

- **Date**: 2026-11-29
- **Status**: Accepted (Updated per Phase 1 authorization)
- **Context**: Laboratory data, bench notes, unpublished research, and equipment photographs can contain sensitive, proprietary, or pre-publication information. Connectivity in underground or shielded lab facilities can be intermittent.
- **Decision**:
  - A strict, hardcoded AI Gateway enforces three distinct inference workflows:
    1. **`ONLY_ON_DEVICE` (Private Bench & Evidence Workflow)**:
       - **Scope**: Private experimental photographs, unpublished research notes, confidential laboratory records, and sensitive experimental evidence.
       - **Execution**: Processed exclusively via Gemini Nano running locally in Chrome.
       - **Fail-Closed Rule**: Private raw data must **never** automatically fall back to the cloud. If local inference is uninitialized, unsupported, or unavailable, the system preserves the record intact, flags it for manual review, or defers the AI operation. It must **never** silently replace the private input with a synthetic example, nor transmit it over the network.
    2. **`PREFER_ON_DEVICE` (Public & Synthetic Fallback Workflow)**:
       - **Scope**: Public experiment protocols, synthetic demonstration cases, explicitly approved non-sensitive inputs, and approved sanitized information.
       - **Execution**: Attempts local on-device inference first. If on-device inference is genuinely unavailable, unsupported, or uninitialized, the Firebase SDK automatically falls back to cloud execution.
       - **Verification**: This mode must demonstrate actual Firebase SDK-managed cloud fallback in telemetry. All synthetic demonstration data must be explicitly labelled as synthetic.
    3. **`ONLY_IN_CLOUD` (Approved Complex Analysis & Narrative Workflow)**:
       - **Scope**: Approved complex multi-run experiment comparisons, approved final report narrative generation, and advanced reasoning on minimized, sanitized data.
       - **Execution**: Cloud inference via Firebase AI Logic Google AI backend.
       - **Pre-Conditions**:
         - Strict data minimization (raw images, physical identities, and unapproved free text are omitted).
         - Active App Check attestation token.
         - Explicit modal user consent: The user is presented with a human-readable preview of the exact JSON payload and its cryptographic hash. Consent is strictly bound to this exact payload and run revision; any mutation of the payload invalidates the consent.
  - **Telemetry Logging**:
    - Telemetry records task type, requested inference mode, actual execution source (`ON_DEVICE` vs `IN_CLOUD`), duration in milliseconds, and pass/fail outcome.
    - Raw user prompts, private notes, and credentials are never stored in telemetry logs.
- **Consequences**:
  - Eliminates unauthorized data leakage of confidential laboratory data.
  - Provides mathematical certainty regarding what data leaves the browser.
  - Transparently discloses synthetic records and actual model source.

---

## ADR-004: Dual-Engine Verification Architecture

- **Date**: 2026-11-29
- **Status**: Accepted
- **Context**: LLMs are notoriously prone to arithmetic hallucinations, off-by-one errors, and invented numerical precision. Conversely, rigid procedural code cannot read multimeter display photographs or evaluate whether a researcher followed procedural wording.
- **Decision**:
  - Verification is partitioned into two distinct, cooperative engines:
    1. **Deterministic Verification Engine**:
       - Calculates electrical resistance: $R(\Omega) = 1000 \times \frac{V(\text{V})}{I(\text{mA})}$.
       - If $I = 0$ or current is missing, returns `undefined`, never defaulting to zero.
       - Evaluates tolerance intervals: $\Delta R = |R_{\text{obs}} - R_{\text{nom}}| \le \text{tolerance}$.
       - Verifies finite numbers, positive counts, required trial counts, and paired readings.
       - Strictly zero LLM involvement in arithmetic or unit conversions.
    2. **Semantic Verification Engine**:
       - Powered by Firebase AI Logic.
       - Multimodal evidence extraction: reads multimeter digits, dial settings, probe connections from photos.
       - Discovers semantic omissions (e.g., protocol specifies "record ambient room temperature before run", but no observation or note exists).
       - Discovers contradictions between student notes and instrument photos.
       - Constrained by strict JSON schemas (Zod) and allowlisted requirement/evidence IDs to prevent hallucinated references.
- **Consequences**:
  - Eliminates AI math errors.
  - Guarantees 100% reproducible and explainable numerical audits.

---

## ADR-005: Offline-First Persistence & Immutable Protocol Snapshots

- **Date**: 2026-11-29
- **Status**: Accepted
- **Context**: The existing prototype stores all workspace data in a single `localStorage` key (`labtrace.workspace.v1`). `localStorage` has a ~5MB limit, cannot store binary Blobs efficiently (forcing large base64 strings), and lacks transaction support. Furthermore, editing a protocol in the prototype silently alters past experiment runs.
- **Decision**:
  - Migrate storage to **Dexie.js / IndexedDB**:
    - Table `protocols`: Protocol metadata.
    - Table `protocolVersions`: Immutable versioned protocol specifications with cryptographic content hash (`sourceHash`).
    - Table `runs`: Experiment runs bound to an immutable `protocolVersionId` snapshot.
    - Table `measurements`: Recorded observations linked to requirement specs and evidence IDs.
    - Table `evidence`: Binary blobs (PNG, JPEG), text files, MIME types, and SHA-256 hashes.
    - Table `findings`: Detected discrepancies with source provenance.
    - Table `reviewEvents`: Immutable audit history of human decisions.
    - Table `telemetry`: Local inference telemetry events.
  - **Protocol Immutability**: Once approved, a `ProtocolVersion` cannot be modified. Any changes generate a new version (`v1.1`, `v2.0`). Existing runs retain their original approved snapshot. A content hash (`sourceHash`) is computed to demonstrate content consistency across revisions, but it must not be described as cryptographic proof of authenticity or a tamper-proof audit system.
  - **Run Revisioning**: Any edit to measurements or evidence increments `run.revision` and marks existing verification findings and reports as `STALE`, requiring re-verification.
- **Consequences**:
  - Reliable offline storage capable of handling megabytes of laboratory images.
  - Full auditability without retroactive mutation of historical scientific records.
  - Clear, honest positioning of content hashing (demonstrates data consistency, not proof of authenticity).

---

## ADR-006: Phased Execution & Fail-Closed Gatekeeping

- **Date**: 2026-11-29
- **Status**: Accepted
- **Context**: Hackathon projects often fail by rushing into UI development before validating high-risk AI SDK dependencies or App Check integrations.
- **Decision**:
  - Strict compliance with the 11-phase sequence (Phases 0 through 10).
  - **Phase 0**: Audit, hardware discovery, blocker isolation, baseline documentation.
  - **Phase 1**: Prove real Firebase AI Logic hybrid inference (local Gemini Nano text + image, App Check, cloud execution, safe fallback) in a standalone test harness BEFORE porting the application.
  - **Phase 2**: Port the frontend into modular React/TypeScript/Vite matching approved visual tokens.
  - **Phase 3-8**: Schemas, protocol intelligence, evidence verification, review audit, hybrid router, reproducibility passport.
  - **Phase 9-10**: Hardening, 20-30 synthetic test cases, deployment, video demo, and Devpost packaging.
  - No phase may begin without explicit user authorization following a formal phase report.
- **Consequences**:
  - Eliminates late integration surprises.
  - Ensures genuine technological implementation over cosmetic facade.

---

## ADR-007: Governance of Missing Source Assets

- **Date**: 2026-11-29
- **Status**: Accepted
- **Context**: `LabTrace_Frontend_Source.zip` (containing `index.html`, `styles.css`, `app.js`, `README.md`) was requested in the user prompt but is not currently present in the project workspace or host drive.
- **Decision**:
  - Explicitly document this absence as **BLOCKER-001**.
  - Do not invent an unapproved alternative UI or guess prototype code.
  - Extract and preserve the visual screenshot from the V2.0 DOCX (`desktop-1440px-approved-baseline.png`).
  - Request user to supply `LabTrace_Frontend_Source.zip` before commencing Phase 2 frontend migration.
  - Proceed with Phase 1 Firebase SDK proof-of-concept verification upon user authorization, as Phase 1 tests the AI SDK and App Check independently of the frontend application code.
- **Consequences**:
  - Maintains strict fidelity to the approved design without halting backend/SDK integration planning.

# LabTrace AI — Scientific Reproducibility & Experimental Evidence Intelligence

**Document Version**: 1.0.0  
**Authors**: LabTrace AI Engineering Team  
**Initiative**: Google #BuildHybridAI Hackathon 2026  
**Core Motto**: `labtrace.` | *EXPERIMENTAL INTEGRITY*  

---

## 1. The Reproducibility Crisis in Empirical Science

Modern empirical research faces a well-documented crisis of reproducibility:
- In a landmark 1,500-scientist survey published in *Nature* (Baker, 2016), **over 70% of researchers reported failing to reproduce another scientist's experiments**, and more than 50% reported failing to reproduce their own.
- The root causes are rarely malicious fabrication. Rather, they stem from **the "Bench-to-Publication" verification gap**:
  1. **Transcription & Typographical Errors**: Measurements manually written into paper lab notebooks or spreadsheets often suffer transcription transposition (e.g. entering $2.2\text{ k}\Omega$ instead of $220\ \Omega$, or confusing $mA$ with $A$).
  2. **Uncalibrated or Obscured Instruments**: Discrepancies between instrument readings and recorded values go unnoticed without visual evidence audits.
  3. **Silent Environmental Drift**: Ambient laboratory temperature variations, contact resistance, and self-heating drift alter physical outcomes without documentation.
  4. **Selective Reporting & Retrospective Justification**: Subtle selection of favorable trials (p-hacking) occurs when experimental protocols are not cryptographically fixed before execution.

---

## 2. The Scientific Privacy Dilemma

While Large Language Models offer unprecedented reasoning and data extraction capabilities, their deployment in scientific laboratories has been severely constrained by the **Scientific Privacy Dilemma**:

```mermaid
flowchart LR
    A["Pre-Publication Discovery / Bench Data"] --> B{"Cloud LLM?"}
    B -->|"Upload to Cloud API"| C["IP Leakage & Compliance Violation<br/>(Patent forfeiture, NDA breach)"]
    B -->|"Air-Gapped / No AI"| D["Manual Error-Prone Workflow<br/>(Lost productivity, unverified data)"]
    B -->|"LabTrace AI (Hybrid)"| E["Local Gemini Nano Verification<br/>(Zero raw data leaves device)"]
```

- **Patents and Intellectual Property**: Under global patent laws (e.g. 35 U.S.C. § 102), public disclosure or transmission of unfiled proprietary laboratory formulations to third-party cloud servers can constitute prior art or forfeiture of patent exclusivity.
- **Strict Compliance**: Medical, chemical, semiconductor, and defense laboratories operate under stringent data sovereignty boundaries that forbid external data transmission.
- **The Solution**: A **privacy-first hybrid AI architecture** where raw experimental photographs and bench measurements are processed strictly on-device using Chrome's embedded **Gemini Nano** via the Prompt API. Raw pixels and proprietary tokens **never leave local device memory**.

---

## 3. The Three-Tier Inference Hierarchy (ADR-003)

LabTrace AI establishes a mathematically verified three-tier privacy hierarchy:

```mermaid
flowchart TD
    subgraph Local Device Sandbox
        A["Incoming Research Data"] --> B{Privacy Classification}
        B -->|"Confidential Bench Data"| C["ONLY_ON_DEVICE"]
        B -->|"Public / Synthetic Case"| D["PREFER_ON_DEVICE"]
        B -->|"Approved Export Summary"| E["ONLY_IN_CLOUD"]

        C --> F["Chrome Prompt API (Gemini Nano)"]
        F --> G["Local Fact Extraction"]
        F -.->|"Fail-Closed (Zero Network)"| H["Manual Review / Defer"]

        D --> I["On-Device Execution"]
        I -.->|"SDK Fallback (If Unavailable)"| J["Cloud Vertex AI"]
    end

    subgraph Secure Cloud Gateway
        J --> K["Google AI Cloud"]
        E -->|"Cryptographic Consent"| L["Payload SHA-256 Preview & Approval"]
        L --> K
    end
```

### 1. `ONLY_ON_DEVICE` (Fail-Closed Zero-Network Sandbox)
- **Scope**: Private bench photographs, unreleased semiconductor parameters, confidential research notes.
- **Behavior**: Executes strictly through local Gemini Nano. If the on-device model is unavailable, the system **fails closed**: it records the raw data locally, disables automated extraction, and initiates **exactly zero outbound cloud requests**. No automatic fallback is permitted.

### 2. `PREFER_ON_DEVICE` (Graceful Cloud Fallback)
- **Scope**: Public protocols, explicitly sanitized demonstration benchmarks, open-source scientific standards.
- **Behavior**: Tries local execution first. If the local model is uninstalled or lacks multimodal support, the Firebase AI Logic SDK automatically falls back to Cloud Vertex AI / Gemini 2.5 Flash, transparently tagging the execution source as `in_cloud`.

### 3. `ONLY_IN_CLOUD` (Cryptographically Bound Collaboration)
- **Scope**: Approved cross-run comparative narratives, research passport summaries, and literature synthesis on minimized non-sensitive data.
- **Behavior**: Requires **explicit, payload-bound user consent**. The system computes a cryptographic SHA-256 digest of the payload. If the user approves, the hash is bound to the transmission. If the payload is mutated by even a single character, the consent is invalidated and the transmission is aborted.

---

## 4. The Immutable Reproducibility Passport

Every experiment run in LabTrace AI produces an exportable, self-contained **Reproducibility Passport**:

1. **Cryptographic Integrity**:
   - Immutable snapshot of the approved protocol version (e.g., `v1.2-approved`).
   - SHA-256 digest of all protocol steps, required tolerances, and apparatus specifications.
2. **Raw Evidence & Grounding**:
   - Complete measurement records ($V$, $I$, $R$) with explicit physical units.
   - Cryptographic links to locally stored evidence photographs.
   - Semantic AI fact extraction with explicit user verification markers.
3. **Deterministic Physical Rules**:
   - Complete arithmetic verification traces calculated by client-side TypeScript (Ohm's law $R = V/I$, error percentage $\epsilon_R$, thermal dissipation $P$).
   - Standard GUM uncertainty propagation intervals ($U_{95}(R)$).
4. **Append-Only Audit Trail**:
   - Comprehensive log of every user edit, finding override, and human-in-the-loop review decision.
   - Telemetry log recording exact AI model execution sources (`on_device` vs `in_cloud`), measured latencies, and zero-leakage assertions.
5. **Human-in-the-Loop Certification**:
   - Every anomalous or warning observation requires researcher review notes before passport finalization.
   - The passport is exportable as a standardized JSON structure or print-ready A4 PDF document for laboratory archives and peer-reviewed supplementary materials.

---

## 5. Architectural References
- **Specification**: [LabTrace AI Phased Antigravity Specification V2.0](file:///c:/Users/Lenovo/Desktop/project---1/LabTrace_AI_Phased_Antigravity_Specification_v2.docx)
- **Architectural Decision Records**: [docs/decisions.md](file:///c:/Users/Lenovo/Desktop/project---1/docs/decisions.md)
- **Deterministic Validation Specification**: [docs/scientific-validation-engine.md](file:///c:/Users/Lenovo/Desktop/project---1/docs/scientific-validation-engine.md)
- **Synthetic Benchmark Suite**: [docs/synthetic-datasets.md](file:///c:/Users/Lenovo/Desktop/project---1/docs/synthetic-datasets.md)

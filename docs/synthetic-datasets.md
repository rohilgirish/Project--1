# LabTrace AI — Synthetic Experimental Benchmark Suite

**Document Version**: 1.0.0  
**Status**: APPROVED SYNTHETIC BENCHMARK SPECIFICATION  
**Primary Experiment Focus**: Direct Current Ohm's Law Verification ($R = V/I$)  
**Dataset File**: [docs/synthetic-datasets.json](file:///c:/Users/Lenovo/Desktop/project---1/docs/synthetic-datasets.json)  

---

## 1. Overview & Purpose

In compliance with the master LabTrace AI specification (Phase 9 requirements) and the approved parallel development strategy:
- **No Hallucinated Benchmarks**: All sample records are explicitly labelled `SYNTHETIC_BENCHMARK`.
- **Reproducible Evaluation**: 25 meticulously parameterized synthetic electronic bench test cases are provided to ground the scientific validation engine, multimodal evidence extraction, and anomaly detection rules.
- **Three-Way Engine Comparison**: Evaluates and compares:
  1. Conventional deterministic threshold checklist (standard rules).
  2. Local-first hybrid verification (Gemini Nano on-device + deterministic engine).
  3. Cloud synthesis (sanitized summary narrative).

---

## 2. Test Category Breakdown

| Category | Count | Focus & Failure Mode |
| :--- | :---: | :--- |
| **`NOMINAL_IN_SPEC`** | 9 | Standard conformance across 100 $\Omega$, 220 $\Omega$, 470 $\Omega$, 1.0 $k\Omega$, and 10.0 $k\Omega$ resistor ranges; includes 4-point linear $V-I$ excitation sweep. |
| **`TOLERANCE_WARNING`** | 3 | Marginal deviations just outside or near rated tolerance bands (+5.4%, +1.8% on 1% precision, -5.8%); triggers soft warning flags. |
| **`OUT_OF_SPEC_VIOLATION`**| 3 | Severe component mismatches (10x color band misread 2.2 $k\Omega$ vs 220 $\Omega$; 0.1x misread 47 $\Omega$ vs 470 $\Omega$; thermal degradation +85%). |
| **`INSTRUMENT_ANOMALY`** | 4 | Physical anomalies: probe polarity reversal ($I < 0$), zero voltage with active current (energy violation), open-circuit division by zero, and thermal wattage overload ($P > P_{rated}$). |
| **`EVIDENCE_GLARE_UNREADABLE`** | 2 | Optical glare and focal blur on LCD meter displays; verifies that local AI returns `visibleReading: null` without hallucinating obscured digits. |
| **`MISSING_EVIDENCE`** | 1 | Observation submitted without required instrument photograph; affects run completeness score. |
| **`EVIDENCE_DISCREPANCY`** | 1 | Transcription error: entered value diverges from verified OCR display reading. |
| **`UNIT_MISMATCH`** | 1 | Unit confusion: $mA$ entered as $A$ (1000x scaling mismatch). |
| **`DRIFT_TEMPERATURE_COEFFICIENT`** | 1 | Joule self-heating thermal drift ($P = 0.231\text{ W}$ on $0.25\text{ W}$ resistor) exhibiting $+3.99\%$ PTC resistance shift. |
| **Total Benchmark Cases** | **25** | **Comprehensive electronic bench coverage** |

---

## 3. Ground Truth Evaluation Metrics

Per specification lines 442–444, performance on this benchmark suite is evaluated without simulated or fabricated accuracy numbers:

1. **Precision & Recall**:
   $$\text{Precision} = \frac{\text{True Positives}}{\text{True Positives} + \text{False Positives}}$$
   $$\text{Recall} = \frac{\text{True Positives}}{\text{True Positives} + \text{False Negatives}}$$
   *Where a "Positive" represents the correct detection of a non-conformance, anomaly, or discrepancy.*

2. **Extraction Accuracy**:
   $$\text{Extraction Accuracy} = \frac{\text{Correctly Extracted Labeled Fields}}{\text{Total Tested Ground Truth Fields}}$$

3. **Traceability Index**:
   $$\text{Traceability} = \frac{\text{Findings with Valid Relevant Source/Requirement Refs}}{\text{Total Applicable Findings}}$$

4. **Latency Separation**:
   Real-time reporting separating local Prompt API latency, cloud round-trip latency, and deterministic math calculation time.

---

## 4. Benchmark Case Registry Summary

| Case ID | Nominal $R$ | Excitation $V$ | Measured $I$ | Expected $R_{calc}$ | Error % | Expected Engine Verdict |
| :--- | :---: | :---: | :---: | :---: | :---: | :--- |
| `SYNTH-OHM-001` | $220\ \Omega$ (5%) | $5.00\text{ V}$ | $22.73\text{ mA}$ | $219.97\ \Omega$ | $0.01\%$ | `VERIFIED_CONFORMANT` |
| `SYNTH-OHM-002` | $470\ \Omega$ (1%) | $3.30\text{ V}$ | $7.04\text{ mA}$ | $468.75\ \Omega$ | $0.27\%$ | `VERIFIED_CONFORMANT` |
| `SYNTH-OHM-003` | $1000\ \Omega$ (5%) | $10.00\text{ V}$ | $9.92\text{ mA}$ | $1008.06\ \Omega$ | $0.81\%$ | `VERIFIED_CONFORMANT` |
| `SYNTH-OHM-004` | $10000\ \Omega$ (1%) | $12.00\text{ V}$ | $1.205\text{ mA}$ | $9958.51\ \Omega$ | $0.41\%$ | `VERIFIED_CONFORMANT` |
| `SYNTH-OHM-005` | $100\ \Omega$ (5%) | $2.00\text{ V}$ | $19.80\text{ mA}$ | $101.01\ \Omega$ | $1.01\%$ | `VERIFIED_CONFORMANT` |
| `SYNTH-OHM-006` | $220\ \Omega$ (5%) | $5.00\text{ V}$ | $21.56\text{ mA}$ | $231.91\ \Omega$ | $5.41\%$ | `TOLERANCE_WARNING` |
| `SYNTH-OHM-007` | $470\ \Omega$ (1%) | $4.70\text{ V}$ | $9.82\text{ mA}$ | $478.62\ \Omega$ | $1.83\%$ | `TOLERANCE_WARNING` |
| `SYNTH-OHM-008` | $330\ \Omega$ (5%) | $3.30\text{ V}$ | $10.61\text{ mA}$ | $311.03\ \Omega$ | $5.75\%$ | `TOLERANCE_WARNING` |
| `SYNTH-OHM-009` | $220\ \Omega$ (5%) | $5.00\text{ V}$ | $2.27\text{ mA}$ | $2202.64\ \Omega$ | $901.20\%$ | `NON_CONFORMANT_FAIL` |
| `SYNTH-OHM-010` | $470\ \Omega$ (5%) | $2.00\text{ V}$ | $42.55\text{ mA}$ | $47.00\ \Omega$ | $90.00\%$ | `NON_CONFORMANT_FAIL` |
| `SYNTH-OHM-011` | $100\ \Omega$ (5%) | $3.70\text{ V}$ | $20.00\text{ mA}$ | $185.00\ \Omega$ | $85.00\%$ | `NON_CONFORMANT_FAIL` |
| `SYNTH-OHM-012` | $220\ \Omega$ (5%) | $5.00\text{ V}$ | $-22.70\text{ mA}$ | $-220.26\ \Omega$ | — | `PHYSICAL_ANOMALY` |
| `SYNTH-OHM-013` | $1000\ \Omega$ (5%) | $0.00\text{ V}$ | $5.00\text{ mA}$ | $0.00\ \Omega$ | — | `PHYSICAL_ANOMALY` |
| `SYNTH-OHM-014` | $220\ \Omega$ (5%) | $5.00\text{ V}$ | $0.00\text{ mA}$ | $\infty$ | — | `PHYSICAL_ANOMALY` |
| `SYNTH-OHM-015` | $20\ \Omega$ (5%) | $3.00\text{ V}$ | $150.00\text{ mA}$ | $20.00\ \Omega$ | $0.00\%$ | `THERMAL_OVERLOAD_WARNING` |
| `SYNTH-OHM-016` | $220\ \Omega$ (5%) | $5.00\text{ V}$ | $22.70\text{ mA}$ | $220.26\ \Omega$ | $0.12\%$ | `EVIDENCE_UNREADABLE` |
| `SYNTH-OHM-017` | $1000\ \Omega$ (5%) | $10.00\text{ V}$ | $10.00\text{ mA}$ | $1000.00\ \Omega$ | $0.00\%$ | `EVIDENCE_UNREADABLE` |
| `SYNTH-OHM-018` | $470\ \Omega$ (1%) | $4.70\text{ V}$ | $10.00\text{ mA}$ | $470.00\ \Omega$ | $0.00\%$ | `EVIDENCE_MISSING` |
| `SYNTH-OHM-019` | $220\ \Omega$ (5%) | $5.00\text{ V}$ | $27.75\text{ mA}$ | $180.18\ \Omega$ | $18.10\%$ | `TRANSCRIPTION_DISCREPANCY` |
| `SYNTH-OHM-020` | $220\ \Omega$ (5%) | $5.00\text{ V}$ | $0.0227\text{ mA}$ | $220.26\text{ k}\Omega$ | $100020\%$ | `UNIT_MISMATCH_SUSPECTED` |
| `SYNTH-OHM-021` | $220\ \Omega$ (5%) | $1.00\text{ V}$ | $4.55\text{ mA}$ | $219.78\ \Omega$ | $0.10\%$ | `VERIFIED_CONFORMANT` |
| `SYNTH-OHM-022` | $220\ \Omega$ (5%) | $2.50\text{ V}$ | $11.36\text{ mA}$ | $220.07\ \Omega$ | $0.03\%$ | `VERIFIED_CONFORMANT` |
| `SYNTH-OHM-023` | $220\ \Omega$ (5%) | $5.00\text{ V}$ | $22.73\text{ mA}$ | $219.97\ \Omega$ | $0.01\%$ | `VERIFIED_CONFORMANT` |
| `SYNTH-OHM-024` | $220\ \Omega$ (5%) | $7.50\text{ V}$ | $34.09\text{ mA}$ | $220.01\ \Omega$ | $0.00\%$ | `VERIFIED_CONFORMANT` |
| `SYNTH-OHM-025` | $100\ \Omega$ (5%) | $4.90\text{ V}$ | $47.12\text{ mA}$ | $103.99\ \Omega$ | $3.99\%$ | `VERIFIED_CONFORMANT_ELEVATED_TEMP` |

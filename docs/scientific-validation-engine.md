# LabTrace AI — Deterministic Scientific Validation Engine Specification

**Document Version**: 1.0.0  
**Domain**: Direct Current Circuit Analysis & Ohm's Law Verification  
**Standard Compliance**: JCGM 100:2008 (GUM — Guide to the Expression of Uncertainty in Measurement)  
**Execution Architecture**: Deterministic Client-Side TypeScript (No LLM Mathematical Hallucination)  

---

## 1. Architectural Philosophy: The Determinism Boundary

A fundamental tenet of LabTrace AI (codified in ADR-002) is that **Large Language Models must NEVER be trusted to perform scientific calculations, unit conversions, or arithmetic comparisons**.

- **Role of Generative AI**: Semantic perception only — extracting readings, units, settings, and instrument labels from unstructured bench text or multimeter photographs.
- **Role of Scientific Engine**: Pure, deterministic mathematical evaluation — verifying adherence to physical laws, propagating measurement uncertainties, calculating tolerances, and issuing immutable pass/warning/fail findings.

```mermaid
flowchart TD
    A["Raw Multimeter Photo / Bench Text"] --> B["On-Device AI (Gemini Nano)"]
    B -->|"Semantic Extraction (JSON)"| C["Zod Runtime Schema Validation"]
    C -->|"Validated Measurement Facts"| D["Deterministic Scientific Engine"]
    E["Approved Protocol Snapshot (Immutable)"] --> D
    D --> F["Ohm's Law Engine: R = V / I"]
    D --> G["Power Dissipation: P = V * I"]
    D --> H["GUM Uncertainty Propagation"]
    D --> I["Tolerance & Anomaly State Machine"]
    F & G & H & I --> J["Immutable Verification Finding (Audit Trail)"]
```

---

## 2. Core Mathematical Formulations

### 2.1 Ohm's Law and Parameter Derivation
For an ideal linear resistor under constant direct current excitation:
$$R_{\text{calc}} = \frac{V_{\text{meas}}}{I_{\text{meas}}}$$
Where:
- $V_{\text{meas}}$ is the verified excitation voltage across the component in Volts ($\text{V}$).
- $I_{\text{meas}}$ is the verified through-current in Amperes ($\text{A}$), converted from $\text{mA}$ via $I_{\text{A}} = I_{\text{mA}} \times 10^{-3}$.

### 2.2 Error and Tolerance Bounds
The absolute delta $\Delta R$ and relative percentage error $\epsilon_R$:
$$\Delta R = R_{\text{calc}} - R_{\text{nominal}}$$
$$\epsilon_R = \frac{|R_{\text{calc}} - R_{\text{nominal}}|}{R_{\text{nominal}}} \times 100\%$$

Given nominal component tolerance $\tau$ (e.g., $5.0\%$ for gold-band carbon film, $1.0\%$ for brown-band metal film), the acceptance interval $[R_{\min}, R_{\max}]$ is:
$$R_{\min} = R_{\text{nominal}} \left(1 - \frac{\tau}{100}\right), \quad R_{\max} = R_{\text{nominal}} \left(1 + \frac{\tau}{100}\right)$$

### 2.3 Power Dissipation and Thermal Stress
To prevent catastrophic component burnout or thermal coefficient warping:
$$P_{\text{calc}} = V_{\text{meas}} \cdot I_{\text{meas}} = I_{\text{meas}}^2 \cdot R_{\text{calc}}$$
The engine evaluates the thermal safety factor:
$$\eta_P = \frac{P_{\text{calc}}}{P_{\text{rated}}}$$
- If $\eta_P > 1.0$: Component operates above rated dissipation ($P > P_{\text{rated}}$); immediate **`THERMAL_OVERLOAD_WARNING`** is triggered.
- If $0.8 \le \eta_P \le 1.0$: Warning for elevated temperature coefficient drift (**`PTC_DRIFT_SUSPECTED`**).

### 2.4 Measurement Uncertainty Propagation (GUM Standard)
In accordance with GUM Section 5.1, the combined standard uncertainty $u_c(R)$ is derived via first-order Taylor series approximation:
$$u_c(R) = \sqrt{\left(\frac{\partial R}{\partial V}\right)^2 u^2(V) + \left(\frac{\partial R}{\partial I}\right)^2 u^2(I) + 2\left(\frac{\partial R}{\partial V}\right)\left(\frac{\partial R}{\partial I}\right) u(V, I)}$$

Assuming uncorrelated voltage and current meters ($u(V, I) = 0$):
$$\frac{\partial R}{\partial V} = \frac{1}{I}, \quad \frac{\partial R}{\partial I} = -\frac{V}{I^2}$$
Substituting yields the relative combined uncertainty:
$$\frac{u_c(R)}{R_{\text{calc}}} = \sqrt{\left(\frac{u(V)}{V_{\text{meas}}}\right)^2 + \left(\frac{u(I)}{I_{\text{meas}}}\right)^2}$$
Expanded uncertainty with coverage factor $k = 2$ (approx. 95% confidence):
$$U_{95}(R) = 2 \cdot u_c(R)$$

---

## 3. Engine State Machine & Finding Lifecycle

The validation engine processes measurements through a strict, deterministic finite state machine (FSM):

```mermaid
stateDiagram-v2
    [*] --> InputValidation
    InputValidation --> PhysicalAnomalyCheck: Valid Numbers
    InputValidation --> IncompleteObservation: Missing / Glare / NaN

    PhysicalAnomalyCheck --> AnomalyDetected: V<=0 and I>0, or I<0, or I=0
    PhysicalAnomalyCheck --> PowerCheck: Physical Bounds OK

    PowerCheck --> ThermalOverload: P > P_rated
    PowerCheck --> ToleranceEvaluation: P <= P_rated

    ToleranceEvaluation --> VerifiedConformant: eps <= tau
    ToleranceEvaluation --> ToleranceWarning: tau < eps <= 1.5 * tau
    ToleranceEvaluation --> NonConformantFail: eps > 1.5 * tau

    AnomalyDetected --> [*]
    ThermalOverload --> [*]
    VerifiedConformant --> [*]
    ToleranceWarning --> [*]
    NonConformantFail --> [*]
    IncompleteObservation --> [*]
```

### Deterministic State Definitions:
1. **`VERIFIED_CONFORMANT`**:
   - Condition: $\epsilon_R \le \tau$ AND $P_{\text{calc}} \le P_{\text{rated}}$ AND polarity normal.
   - Outcome: Observation marked verified. Included in numerator of run completeness.
2. **`TOLERANCE_WARNING`**:
   - Condition: $\tau < \epsilon_R \le 1.5 \cdot \tau$.
   - Outcome: Marginal drift noted (e.g. contact resistance, lead wire resistance). Requires human review acknowledgment before passport export.
3. **`NON_CONFORMANT_FAIL`**:
   - Condition: $\epsilon_R > 1.5 \cdot \tau$.
   - Outcome: Severe failure. Component mismatch or defective part. Run cannot be certified conformant without explicit review note.
4. **`PHYSICAL_ANOMALY`**:
   - Condition: $I_{\text{meas}} < 0$ (reversed leads) OR ($V_{\text{meas}} = 0$ AND $I_{\text{meas}} > 0$) OR ($V_{\text{meas}} > 0$ AND $I_{\text{meas}} = 0$).
   - Outcome: Unphysical condition detected. Alert surfaced to check physical circuit wiring.
5. **`TRANSCRIPTION_DISCREPANCY`**:
   - Condition: $|R_{\text{user}} - R_{\text{ocr}}| > 0.05 \cdot R_{\text{user}}$.
   - Outcome: User manual input contradicts OCR visual reading extracted from uploaded image.
6. **`EVIDENCE_UNREADABLE`**:
   - Condition: OCR reading returned `null` or unreadable flag.
   - Outcome: Prompt for manual verification or recapture.

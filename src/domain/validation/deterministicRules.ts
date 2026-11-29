import { DeterministicCheck, ExperimentRun, Protocol } from '../models/types';
import { calculateResistance } from '../calculations/scientificMath';

export interface CompletenessResult {
  done: number;
  total: number;
  percent: number;
  unresolvedCount: number;
}

/**
 * Executes the 4 deterministic protocol compliance checks on an experiment run.
 * Follows exact rules from reference prototype checks(), honoring the run's protocol snapshot.
 *
 * Rules:
 * S1: Validates nominal resistor record against protocol snapshot nominal & configured tolerance.
 * S2: Validates instrument settings / configuration documentation.
 * S3: Validates that all protocol-mandated trials have complete, non-zero, finite valid observations.
 * S4: Validates that supporting evidence with real content is specifically linked to the required step.
 */
export function runDeterministicChecks(
  run: ExperimentRun,
  protocol: Protocol | undefined
): DeterministicCheck[] {
  // Use run's immutable protocol snapshot if available, falling back to active protocol
  const effectiveProtocol = run.protocolSnapshot || protocol;
  if (!effectiveProtocol) return [];

  // 1. Valid trials: Only complete, finite pairs with non-zero current count as valid trials
  const validPairs = run.measurements.filter((m) => {
    const calc = calculateResistance(m.v, m.i);
    return calc.isValid && calc.resistance !== null && Number.isFinite(calc.resistance);
  });

  // 2. Resistor check: Must match nominal within tolerance or exact value
  const resistorNum = Number(run.resistor);
  const tolPercent = effectiveProtocol.tolerancePercent ?? 5;
  const isResistorValid =
    run.resistor.trim() !== '' &&
    Number.isFinite(resistorNum) &&
    resistorNum > 0 &&
    (effectiveProtocol.nominal === 0 ||
      Math.abs(resistorNum - effectiveProtocol.nominal) / effectiveProtocol.nominal <= tolPercent / 100);

  // 3. Evidence check: Find evidence step (default S4) and verify linked evidence has real content
  const evidenceStep = effectiveProtocol.steps.find((s) => s.kind === 'evidence')?.id || 'S4';
  const hasLinkedEvidence = run.evidence.some(
    (e) =>
      e.step === evidenceStep &&
      ((typeof e.text === 'string' && e.text.trim().length > 0) ||
        (typeof e.dataUrl === 'string' && e.dataUrl.trim().length > 0))
  );

  return [
    {
      id: 'resistor',
      step: 'S1',
      ok: isResistorValid,
      title: 'Nominal resistor not confirmed',
      detail: `Expected nominal value: ${effectiveProtocol.nominal || 'specified by protocol'} Ω (±${tolPercent}%). Recorded: ${
        run.resistor || 'not recorded'
      }.`,
    },
    {
      id: 'settings',
      step: 'S2',
      ok: run.settings.trim().length > 0,
      title: 'Instrument settings missing',
      detail: 'Document instrument configuration or range.',
    },
    {
      id: 'trials',
      step: 'S3',
      ok: validPairs.length >= effectiveProtocol.requiredTrials,
      title: 'Incomplete trial record',
      detail: `${validPairs.length} of ${effectiveProtocol.requiredTrials} required paired observations recorded.`,
    },
    {
      id: 'evidence',
      step: evidenceStep,
      ok: hasLinkedEvidence,
      title: 'Supporting record missing',
      detail: `Attach a supporting observation note or photograph specifically linked to step ${evidenceStep}.`,
    },
  ];
}

/**
 * Computes documentation completeness percentage and counts.
 * Clarification: Documentation completeness measures record coverage, not empirical scientific truth.
 */
export function calculateCompleteness(checks: DeterministicCheck[]): CompletenessResult {
  const total = checks.length;
  if (total === 0) return { done: 0, total: 0, percent: 0, unresolvedCount: 0 };

  const done = checks.filter((c) => c.ok).length;
  const percent = Math.round((done / total) * 100);
  const unresolvedCount = total - done;

  return {
    done,
    total,
    percent,
    unresolvedCount,
  };
}

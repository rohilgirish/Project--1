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
 * Follows exact rules from reference prototype checks().
 */
export function runDeterministicChecks(
  run: ExperimentRun,
  protocol: Protocol | undefined
): DeterministicCheck[] {
  if (!protocol) return [];

  // 1. Valid pairs count
  const validPairs = run.measurements.filter((m) => {
    const calc = calculateResistance(m.v, m.i);
    return calc.isValid;
  });

  const resistorNum = Number(run.resistor);
  const isResistorValid =
    run.resistor.trim() !== '' &&
    Number.isFinite(resistorNum) &&
    resistorNum > 0 &&
    (protocol.nominal === 0 || Math.abs(resistorNum - protocol.nominal) < 1e-9);

  return [
    {
      id: 'resistor',
      step: 'S1',
      ok: isResistorValid,
      title: 'Nominal resistor not confirmed',
      detail: `Expected nominal value: ${protocol.nominal || 'specified by protocol'} Ω. Recorded: ${run.resistor || 'not recorded'}.`,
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
      ok: validPairs.length >= protocol.requiredTrials,
      title: 'Incomplete trial record',
      detail: `${validPairs.length} of ${protocol.requiredTrials} required paired observations recorded.`,
    },
    {
      id: 'evidence',
      step: 'S4',
      ok: run.evidence.some((e) => e.step === 'S4'),
      title: 'Supporting record missing',
      detail: 'Attach a supporting observation note or photograph to step S4.',
    },
  ];
}

/**
 * Computes documentation completeness percentage and counts.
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

import { DeterministicCheck, ExperimentRun, Protocol, Finding } from '../models/types';
import { calculateResistance } from '../calculations/scientificMath';
import { labCases, evaluateCase, LabCase } from '../../features/labCatalog/cases';

export interface CompletenessResult {
  done: number;
  total: number;
  percent: number;
  unresolvedCount: number;
}

/**
 * Executes deterministic protocol compliance checks on an experiment run.
 * Supports all 100 multidisciplinary experiment cases as well as legacy Ohm's law runs.
 */
export function runDeterministicChecks(
  run: ExperimentRun,
  protocol: Protocol | undefined
): DeterministicCheck[] {
  const effectiveProtocol = run.protocolSnapshot || protocol;
  if (!effectiveProtocol) return [];

  const isOhmLaw =
    effectiveProtocol.id === 'P-001' ||
    run.protocolId === 'P-001' ||
    (!run.templateId && !effectiveProtocol.templateId);

  const matchedCase: LabCase | undefined = run.templateId
    ? labCases.find((c) => c.id === run.templateId)
    : effectiveProtocol.templateId
    ? labCases.find((c) => c.id === effectiveProtocol.templateId)
    : undefined;

  if (!isOhmLaw && matchedCase) {
    const trials = run.trials || [];
    const evaluations = trials.map((t) => evaluateCase(matchedCase, t));
    const validTrials = evaluations.filter((e) => e.status === 'within');
    const totalRequired = effectiveProtocol.requiredTrials || 3;

    // S1: Reference check (governing equation and target reference)
    const target = matchedCase.target;
    const hasReference = Number.isFinite(target);

    // S2: Settings and assumptions check
    const hasSettings =
      (run.settings && run.settings.trim().length > 0) ||
      (run.notes && run.notes.trim().length > 0);

    // S3: Trials observation completeness check
    const completeTrialsCount = evaluations.filter((e) => e.status === 'within' || e.status === 'outside').length;
    const isTrialsComplete = trials.length >= totalRequired && completeTrialsCount >= totalRequired;

    // S4: Evidence check (notes or uploaded photos)
    const evidenceStep = effectiveProtocol.steps.find((s) => s.kind === 'evidence')?.id || 'S4';
    const hasLinkedEvidence = run.evidence.some(
      (e) =>
        e.step === evidenceStep &&
        ((typeof e.text === 'string' && e.text.trim().length > 0) ||
          (typeof e.dataUrl === 'string' && e.dataUrl.trim().length > 0))
    );

    return [
      {
        id: 'reference',
        step: 'S1',
        ok: hasReference,
        title: 'Governing equation & reference documented',
        detail: `Equation: ${matchedCase.formula}. Target reference: ${matchedCase.target} ${matchedCase.unit} (±${matchedCase.tolerance}${
          matchedCase.toleranceKind === 'percent' ? '%' : ' ' + matchedCase.unit
        }).`,
      },
      {
        id: 'settings',
        step: 'S2',
        ok: Boolean(hasSettings),
        title: 'Instrument configuration & bench assumptions',
        detail: hasSettings
          ? 'Instrument settings and scenario assumptions documented.'
          : 'Document instrument configuration, tare settings, or environmental assumptions.',
      },
      {
        id: 'trials',
        step: 'S3',
        ok: isTrialsComplete,
        title: isTrialsComplete ? 'Complete trial observations' : 'Incomplete trial observations',
        detail: `${completeTrialsCount} of ${totalRequired} required trial observations recorded (${validTrials.length} within reference tolerance).`,
      },
      {
        id: 'evidence',
        step: evidenceStep,
        ok: hasLinkedEvidence,
        title: hasLinkedEvidence ? 'Supporting evidence attached' : 'Supporting record missing',
        detail: hasLinkedEvidence
          ? 'Supporting observation note or photograph attached.'
          : `Attach a supporting observation note or photograph specifically linked to step ${evidenceStep}.`,
      },
    ];
  }

  // Legacy Ohm's Law Check (P-001 / LT-001 / LT-002)
  const validPairs = (run.measurements || []).filter((m) => {
    const calc = calculateResistance(m.v, m.i);
    return calc.isValid && calc.resistance !== null && Number.isFinite(calc.resistance);
  });

  const resistorNum = Number(run.resistor);
  const tolPercent = effectiveProtocol.tolerancePercent ?? 5;
  const nominalVal = effectiveProtocol.nominal ?? 220;
  const isResistorValid =
    run.resistor &&
    run.resistor.trim() !== '' &&
    Number.isFinite(resistorNum) &&
    resistorNum > 0 &&
    (nominalVal === 0 || Math.abs(resistorNum - nominalVal) / nominalVal <= tolPercent / 100);

  const evidenceStep = effectiveProtocol.steps.find((s) => s.kind === 'evidence')?.id || 'S4';
  const hasLinkedEvidence = (run.evidence || []).some(
    (e) =>
      e.step === evidenceStep &&
      ((typeof e.text === 'string' && e.text.trim().length > 0) ||
        (typeof e.dataUrl === 'string' && e.dataUrl.trim().length > 0))
  );

  return [
    {
      id: 'resistor',
      step: 'S1',
      ok: Boolean(isResistorValid),
      title: 'Nominal resistor not confirmed',
      detail: `Expected nominal value: ${nominalVal} Ω (±${tolPercent}%). Recorded: ${
        run.resistor || 'not recorded'
      }.`,
    },
    {
      id: 'settings',
      step: 'S2',
      ok: Boolean(run.settings && run.settings.trim().length > 0),
      title: 'Instrument settings missing',
      detail: 'Document instrument configuration or range.',
    },
    {
      id: 'trials',
      step: 'S3',
      ok: validPairs.length >= (effectiveProtocol.requiredTrials || 3),
      title: 'Incomplete trial record',
      detail: `${validPairs.length} of ${effectiveProtocol.requiredTrials || 3} required paired observations recorded.`,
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
 * Generates automated rule-based findings for multidisciplinary or Ohm runs.
 */
export function generateRunFindings(run: ExperimentRun): Finding[] {
  const findings: Finding[] = [];
  const matchedCase: LabCase | undefined = run.templateId
    ? labCases.find((c) => c.id === run.templateId)
    : undefined;

  if (matchedCase && run.trials) {
    run.trials.forEach((trialRow, i) => {
      const evaluation = evaluateCase(matchedCase, trialRow);
      if (evaluation.status === 'outside') {
        findings.push({
          id: `discrepancy-trial-${i + 1}`,
          step: 'S3',
          runId: run.id,
          title: `Trial ${i + 1} Numerical Discrepancy`,
          detail: `Calculated ${evaluation.value !== null ? Number(evaluation.value.toPrecision(6)) : '—'} ${matchedCase.unit} deviates from target ${matchedCase.target} ${matchedCase.unit} (tolerance ±${matchedCase.tolerance}${matchedCase.toleranceKind === 'percent' ? '%' : ''}).`,
          status: 'Open',
          source: 'Rule-based check',
          severity: 'warn',
          trialIndex: i,
          evidenceIds: [],
        });
      } else if (evaluation.status === 'incomplete') {
        const missingFieldNames = matchedCase.fields.filter((_, j) => !trialRow[j]?.trim());
        findings.push({
          id: `missing-trial-${i + 1}`,
          step: 'S3',
          runId: run.id,
          title: `Trial ${i + 1} Missing Observation`,
          detail: `Missing readings for field(s): ${missingFieldNames.join(', ')}.`,
          status: 'Open',
          source: 'Rule-based check',
          severity: 'error',
          trialIndex: i,
          evidenceIds: [],
        });
      } else if (evaluation.status === 'invalid') {
        findings.push({
          id: `invalid-trial-${i + 1}`,
          step: 'S3',
          runId: run.id,
          title: `Trial ${i + 1} Invalid Input`,
          detail: `Non-numeric or out-of-range floating point input entered for trial ${i + 1}.`,
          status: 'Open',
          source: 'Rule-based check',
          severity: 'error',
          trialIndex: i,
          evidenceIds: [],
        });
      }
    });
  }

  return findings;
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

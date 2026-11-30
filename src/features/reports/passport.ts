import { isOutstanding, type ReviewStatus } from '../review/reviewEngine';

export const scientificDisclaimer =
  'Documentation completeness measures record coverage, not proof of scientific reproducibility or certification.';

export interface PassportTrial {
  value?: number | null;
  resistanceOhm?: number | null;
  consistency: 'within_tolerance' | 'outside_tolerance' | 'review_required' | 'incomplete' | 'invalid';
}

export interface PassportInput {
  runId: string;
  runRevisionId: string;
  protocolVersionId: string;
  createdAt: string;
  checks: readonly { id: string; satisfied: boolean }[];
  trials: readonly PassportTrial[];
  findings: readonly { id: string; status: ReviewStatus; evidenceIds: readonly string[] }[];
  evidenceIds: readonly string[];
  // Multidisciplinary quantity metadata:
  quantityName?: string;
  unit?: string;
  calculationModel?: string;
  referenceValue?: number | null;
  tolerance?: number | null;
  toleranceKind?: 'percent' | 'absolute';
}

export interface Passport {
  schemaVersion: 1;
  runId: string;
  runRevisionId: string;
  protocolVersionId: string;
  createdAt: string;
  quantity: {
    name: string;
    unit: string;
    calculationModel: string;
    referenceValue: number | null;
    tolerance: number | null;
    toleranceKind: 'percent' | 'absolute';
  };
  documentation: { satisfied: number; total: number; percent: number | null };
  measurements: {
    total: number;
    valid: number;
    meanResult: number | null;
    meanResistanceOhm: number | null; // Backward compatibility alias
    withinTolerance: number;
    outsideTolerance: number;
    needsReview: number;
    unit: string;
    quantityName: string;
  };
  findings: { total: number; outstanding: number; corrected: number; dismissed: number; linkedToEvidence: number };
  disclaimer: string;
}

function requireUnique(ids: readonly string[], label: string) {
  if (ids.some((id) => !id.trim()) || new Set(ids).size !== ids.length) {
    throw new Error('Invalid or duplicate ' + label);
  }
}

/**
 * Extracts the finite signed measurement value from a trial, supporting both
 * generic multidisciplinary values (including 0 and negative numbers) and legacy resistanceOhm.
 */
export function extractTrialValue(t: PassportTrial): number | null {
  if (t.value !== undefined && t.value !== null && Number.isFinite(t.value)) {
    return t.value;
  }
  if (t.resistanceOhm !== undefined && t.resistanceOhm !== null && Number.isFinite(t.resistanceOhm)) {
    return t.resistanceOhm;
  }
  return null;
}

/** Build a deterministic snapshot from the exact saved run revision. No LLM required. */
export function buildPassport(input: PassportInput): Passport {
  if (
    ![input.runId, input.runRevisionId, input.protocolVersionId].every((s) => s.trim()) ||
    !Number.isFinite(Date.parse(input.createdAt))
  ) {
    throw new Error('Missing snapshot identity.');
  }

  requireUnique(input.checks.map((c) => c.id), 'check ID');
  requireUnique(input.findings.map((f) => f.id), 'finding ID');
  requireUnique(input.evidenceIds, 'evidence ID');

  const evidence = new Set(input.evidenceIds);
  if (input.findings.some((f) => f.evidenceIds.some((id) => !evidence.has(id)))) {
    throw new Error('Broken evidence reference.');
  }

  // Filter valid finite signed measurements (accepts zero, negative, and positive)
  const valid = input.trials.filter((t) => {
    const val = extractTrialValue(t);
    return (
      val !== null &&
      Number.isFinite(val) &&
      ['within_tolerance', 'outside_tolerance', 'review_required'].includes(t.consistency)
    );
  });

  if (
    input.trials.some(
      (t) =>
        ['within_tolerance', 'outside_tolerance'].includes(t.consistency) &&
        !valid.includes(t)
    )
  ) {
    throw new Error('Tolerance verdict without valid measurement.');
  }

  // Incremental mean calculation supporting signed numbers
  let mean = 0;
  valid.forEach((t, index) => {
    const val = extractTrialValue(t)!;
    mean += (val - mean) / (index + 1);
  });

  const satisfied = input.checks.filter((c) => c.satisfied).length;
  const within = valid.filter((t) => t.consistency === 'within_tolerance').length;
  const outside = valid.filter((t) => t.consistency === 'outside_tolerance').length;

  const quantityName =
    input.quantityName ||
    (input.trials.some((t) => t.resistanceOhm !== undefined) ? 'Resistance' : 'Scientific Quantity');
  const unit = input.unit || (input.trials.some((t) => t.resistanceOhm !== undefined) ? 'Ω' : '');
  const calculationModel = input.calculationModel || (unit === 'Ω' ? 'R = V / I' : 'Scientific Formula');

  return {
    schemaVersion: 1,
    runId: input.runId,
    runRevisionId: input.runRevisionId,
    protocolVersionId: input.protocolVersionId,
    createdAt: input.createdAt,
    quantity: {
      name: quantityName,
      unit,
      calculationModel,
      referenceValue: input.referenceValue ?? null,
      tolerance: input.tolerance ?? null,
      toleranceKind: input.toleranceKind || 'absolute',
    },
    documentation: {
      satisfied,
      total: input.checks.length,
      percent: input.checks.length ? Math.round((100 * satisfied) / input.checks.length) : null,
    },
    measurements: {
      total: input.trials.length,
      valid: valid.length,
      meanResult: valid.length ? mean : null,
      meanResistanceOhm: valid.length ? mean : null, // backward compatibility
      withinTolerance: within,
      outsideTolerance: outside,
      needsReview: input.trials.length - within - outside,
      unit,
      quantityName,
    },
    findings: {
      total: input.findings.length,
      outstanding: input.findings.filter((f) => isOutstanding(f.status)).length,
      corrected: input.findings.filter((f) => f.status === 'Corrected').length,
      dismissed: input.findings.filter((f) => f.status === 'Dismissed').length,
      linkedToEvidence: input.findings.filter((f) => f.evidenceIds.length > 0).length,
    },
    disclaimer: scientificDisclaimer,
  };
}

export interface MinimizedSummary {
  documentation: Passport['documentation'];
  measurements: {
    total: number;
    valid: number;
    withinTolerance: number;
    outsideTolerance: number;
    needsReview: number;
    quantityName: string;
    unit: string;
    // Strictly counts and quantity labels only: numerical observation values and aggregates are excluded
  };
  findings: Passport['findings'];
}

/**
 * Produces a sanitized, counts-only summary for cloud synthesis.
 * Excludes raw numerical measurements and numerical aggregates to prevent data leaks.
 */
export function minimizePassport(p: Passport): MinimizedSummary {
  const { documentation: d, measurements: m, findings: f } = p;
  const counts = [
    d.satisfied,
    d.total,
    m.total,
    m.valid,
    m.withinTolerance,
    m.outsideTolerance,
    m.needsReview,
    f.total,
    f.outstanding,
    f.corrected,
    f.dismissed,
    f.linkedToEvidence,
  ];

  if (
    counts.some((n) => !Number.isSafeInteger(n) || n < 0) ||
    d.satisfied > d.total ||
    m.valid > m.total ||
    m.withinTolerance + m.outsideTolerance > m.valid ||
    m.withinTolerance + m.outsideTolerance + m.needsReview !== m.total ||
    f.outstanding + f.corrected + f.dismissed !== f.total ||
    f.linkedToEvidence > f.total ||
    d.percent !== (d.total ? Math.round((100 * d.satisfied) / d.total) : null)
  ) {
    throw new Error('Invalid summary aggregates.');
  }

  return {
    documentation: { satisfied: d.satisfied, total: d.total, percent: d.percent },
    measurements: {
      total: m.total,
      valid: m.valid,
      withinTolerance: m.withinTolerance,
      outsideTolerance: m.outsideTolerance,
      needsReview: m.needsReview,
      quantityName: m.quantityName || 'Scientific Quantity',
      unit: m.unit || '',
    },
    findings: {
      total: f.total,
      outstanding: f.outstanding,
      corrected: f.corrected,
      dismissed: f.dismissed,
      linkedToEvidence: f.linkedToEvidence,
    },
  };
}

export function comparePassports(left: Passport, right: Passport) {
  const sameProtocolVersion = left.protocolVersionId === right.protocolVersionId;
  const sameUnit = left.quantity.unit === right.quantity.unit;
  const sameModel = left.quantity.calculationModel === right.quantity.calculationModel;

  const a = left.measurements.meanResult ?? left.measurements.meanResistanceOhm;
  const b = right.measurements.meanResult ?? right.measurements.meanResistanceOhm;

  const comparable =
    sameProtocolVersion &&
    sameUnit &&
    sameModel &&
    a !== null &&
    b !== null &&
    Number.isFinite(a) &&
    Number.isFinite(b);

  const delta = comparable ? a! - b! : null;
  const relative = delta !== null && b !== 0 && b !== null ? 100 * (delta / b) : null;

  return {
    sameProtocolVersion,
    sameUnit,
    sameModel,
    meanDelta: delta !== null && Number.isFinite(delta) ? delta : null,
    meanDeltaOhm: delta !== null && Number.isFinite(delta) ? delta : null, // legacy alias
    percentDeltaFromRight: relative !== null && Number.isFinite(relative) ? relative : null,
    documentationDeltaPoints:
      sameProtocolVersion && left.documentation.percent !== null && right.documentation.percent !== null
        ? left.documentation.percent - right.documentation.percent
        : null,
    caveat:
      'Descriptive comparison only; does not establish equivalent instruments, conditions or reproducibility.',
  };
}

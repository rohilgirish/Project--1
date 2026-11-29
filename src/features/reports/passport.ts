import { isOutstanding, type ReviewStatus } from '../review/reviewEngine';

export const scientificDisclaimer = 'Documentation completeness measures record coverage, not proof of scientific reproducibility or certification.';

export interface PassportInput {
  runId: string;
  runRevisionId: string;
  protocolVersionId: string;
  createdAt: string;
  checks: readonly { id: string; satisfied: boolean }[];
  trials: readonly { resistanceOhm: number | null; consistency: 'within_tolerance' | 'outside_tolerance' | 'review_required' | 'incomplete' | 'invalid' }[];
  findings: readonly { id: string; status: ReviewStatus; evidenceIds: readonly string[] }[];
  evidenceIds: readonly string[];
}
export interface Passport {
  schemaVersion: 1;
  runId: string;
  runRevisionId: string;
  protocolVersionId: string;
  createdAt: string;
  documentation: { satisfied: number; total: number; percent: number | null };
  measurements: { total: number; valid: number; meanResistanceOhm: number | null; withinTolerance: number; outsideTolerance: number; needsReview: number };
  findings: { total: number; outstanding: number; corrected: number; dismissed: number; linkedToEvidence: number };
  disclaimer: string;
}
function requireUnique(ids: readonly string[], label: string) {
  if (ids.some(id => !id.trim()) || new Set(ids).size !== ids.length) throw new Error('Invalid or duplicate ' + label);
}

/** Build a deterministic snapshot from the exact saved run revision. No LLM required. */
export function buildPassport(input: PassportInput): Passport {
  if (![input.runId, input.runRevisionId, input.protocolVersionId].every(s => s.trim()) ||
      !Number.isFinite(Date.parse(input.createdAt))) throw new Error('Missing snapshot identity.');
  requireUnique(input.checks.map(c => c.id), 'check ID');
  requireUnique(input.findings.map(f => f.id), 'finding ID');
  requireUnique(input.evidenceIds, 'evidence ID');
  const evidence = new Set(input.evidenceIds);
  if (input.findings.some(f => f.evidenceIds.some(id => !evidence.has(id)))) throw new Error('Broken evidence reference.');
  const valid = input.trials.filter(t => t.resistanceOhm !== null &&
    Number.isFinite(t.resistanceOhm) && t.resistanceOhm > 0 &&
    ['within_tolerance','outside_tolerance','review_required'].includes(t.consistency));
  if (input.trials.some(t => ['within_tolerance','outside_tolerance'].includes(t.consistency) && !valid.includes(t)))
    throw new Error('Tolerance verdict without valid resistance.');
  // Incremental mean avoids overflow from summing large finite values.
  let mean = 0;
  valid.forEach((t, index) => { mean += (t.resistanceOhm! - mean) / (index + 1); });
  const satisfied = input.checks.filter(c => c.satisfied).length;
  const within = valid.filter(t => t.consistency === 'within_tolerance').length;
  const outside = valid.filter(t => t.consistency === 'outside_tolerance').length;
  return {
    schemaVersion: 1, runId: input.runId, runRevisionId: input.runRevisionId,
    protocolVersionId: input.protocolVersionId, createdAt: input.createdAt,
    documentation: { satisfied, total: input.checks.length,
      percent: input.checks.length ? Math.round(100 * satisfied / input.checks.length) : null },
    measurements: { total: input.trials.length, valid: valid.length, meanResistanceOhm: valid.length ? mean : null,
      withinTolerance: within, outsideTolerance: outside, needsReview: input.trials.length - within - outside },
    findings: { total: input.findings.length, outstanding: input.findings.filter(f => isOutstanding(f.status)).length,
      corrected: input.findings.filter(f => f.status === 'Corrected').length,
      dismissed: input.findings.filter(f => f.status === 'Dismissed').length,
      linkedToEvidence: input.findings.filter(f => f.evidenceIds.length > 0).length },
    disclaimer: scientificDisclaimer,
  };
}

export interface MinimizedSummary {
  documentation: Passport['documentation'];
  measurements: Passport['measurements'];
  findings: Passport['findings'];
}

/** Allowlist numeric derived fields only; do not spread raw records or free text. */
export function minimizePassport(p: Passport): MinimizedSummary {
  const { documentation: d, measurements: m, findings: f } = p;
  const counts = [d.satisfied,d.total,m.total,m.valid,m.withinTolerance,m.outsideTolerance,m.needsReview,
    f.total,f.outstanding,f.corrected,f.dismissed,f.linkedToEvidence];
  if (counts.some(n => !Number.isSafeInteger(n) || n < 0) ||
      d.satisfied > d.total || m.valid > m.total ||
      m.withinTolerance + m.outsideTolerance > m.valid ||
      m.withinTolerance + m.outsideTolerance + m.needsReview !== m.total ||
      f.outstanding + f.corrected + f.dismissed !== f.total || f.linkedToEvidence > f.total ||
      d.percent !== (d.total ? Math.round(100*d.satisfied/d.total) : null) ||
      (m.valid === 0 ? m.meanResistanceOhm !== null :
        m.meanResistanceOhm === null || !Number.isFinite(m.meanResistanceOhm) || m.meanResistanceOhm <= 0))
    throw new Error('Invalid summary aggregates.');
  return {
    documentation: { satisfied:d.satisfied, total:d.total, percent:d.percent },
    measurements: { total:m.total, valid:m.valid, meanResistanceOhm:m.meanResistanceOhm,
      withinTolerance:m.withinTolerance, outsideTolerance:m.outsideTolerance, needsReview:m.needsReview },
    findings: { total:f.total, outstanding:f.outstanding, corrected:f.corrected, dismissed:f.dismissed,
      linkedToEvidence:f.linkedToEvidence },
  };
}

export function comparePassports(left: Passport, right: Passport) {
  const sameProtocolVersion = left.protocolVersionId === right.protocolVersionId;
  const a = left.measurements.meanResistanceOhm, b = right.measurements.meanResistanceOhm;
  const comparable = sameProtocolVersion && a !== null && b !== null && a > 0 && b > 0 &&
    Number.isFinite(a) && Number.isFinite(b);
  const delta = comparable ? a! - b! : null;
  const relative = delta !== null ? 100 * (delta / b!) : null;
  return {
    sameProtocolVersion,
    meanDeltaOhm: delta !== null && Number.isFinite(delta) ? delta : null,
    percentDeltaFromRight: relative !== null && Number.isFinite(relative) ? relative : null,
    documentationDeltaPoints: sameProtocolVersion && left.documentation.percent !== null && right.documentation.percent !== null
      ? left.documentation.percent - right.documentation.percent : null,
    caveat: 'Descriptive comparison only; does not establish equivalent instruments, conditions or reproducibility.',
  };
}

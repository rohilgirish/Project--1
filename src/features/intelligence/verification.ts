import type { InstrumentExtraction, MeasurementUnit } from './contracts';

export interface Quantity { value: number; unit: MeasurementUnit }
type Dimension = 'voltage' | 'current' | 'resistance' | 'frequency';
const units: Record<MeasurementUnit, readonly [Dimension, number]> = {
  V: ['voltage',1], mV: ['voltage',1e-3], uV: ['voltage',1e-6],
  A: ['current',1], mA: ['current',1e-3], uA: ['current',1e-6],
  'Ω': ['resistance',1], 'kΩ': ['resistance',1e3], 'MΩ': ['resistance',1e6],
  Hz: ['frequency',1], kHz: ['frequency',1e3],
};
function normalize(q: Quantity): { dimension: Dimension; value: number } | null {
  const entry = units[q.unit];
  if (!entry || !Number.isFinite(q.value)) return null;
  const value = q.value * entry[1];
  return Number.isFinite(value) ? { dimension: entry[0], value } : null;
}

export type TrialCheck =
  | { status: 'incomplete' | 'invalid' | 'review_required'; reason: string }
  | { status: 'within_tolerance' | 'outside_tolerance'; resistanceOhm: number; deviationPercent: number };

function parseDecimal(value: string | number): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  const s = value.trim();
  if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.test(s)) return null;
  const numeric = Number(s);
  return Number.isFinite(numeric) ? numeric : null;
}

/** Separate consistency assessment, never a documentation completeness score. */
export function assessOhmTrial(voltage: string | number, currentMilliamp: string | number,
  nominalOhm: number | null, tolerancePercent: number | null): TrialCheck {
  if ((typeof voltage === 'string' && !voltage.trim()) ||
      (typeof currentMilliamp === 'string' && !currentMilliamp.trim())) {
    return { status: 'incomplete', reason: 'Missing paired observation.' };
  }
  const v = parseDecimal(voltage), i = parseDecimal(currentMilliamp);
  if (v === null || i === null || i === 0) return { status: 'invalid', reason: 'Invalid numeric reading or zero current.' };
  const resistanceOhm = (v / i) * 1000;
  if (!Number.isFinite(resistanceOhm)) return { status: 'invalid', reason: 'Nonfinite resistance.' };
  if (resistanceOhm <= 0) return { status: 'review_required', reason: 'Check polarity, zero reading and circuit conditions.' };
  if (nominalOhm === null || tolerancePercent === null || !Number.isFinite(nominalOhm) ||
      nominalOhm <= 0 || !Number.isFinite(tolerancePercent) || tolerancePercent < 0 || tolerancePercent > 100) {
    return { status: 'review_required', reason: 'Approved nominal resistance and tolerance are required.' };
  }
  const deviationPercent = Math.abs(resistanceOhm - nominalOhm) / nominalOhm * 100;
  if (!Number.isFinite(deviationPercent)) return { status: 'invalid', reason: 'Nonfinite deviation.' };
  const roundingMargin = 8 * Number.EPSILON * Math.max(1, tolerancePercent, deviationPercent);
  return {
    status: deviationPercent <= tolerancePercent + roundingMargin ? 'within_tolerance' : 'outside_tolerance',
    resistanceOhm, deviationPercent,
  };
}

export type EvidenceComparison = {
  status: 'consistent' | 'discrepancy' | 'review_required';
  reason: string;
  absoluteDifference?: number;
  allowedDifference?: number;
};

/**
 * Compare ONLY readings explicitly linked to the same quantity and observation.
 * relativeTolerancePercent and absoluteToleranceInBaseUnit must be user/protocol supplied.
 * This check does not establish instrument accuracy or certify the experiment.
 */
export function compareInstrumentEvidence(input: {
  evidence: InstrumentExtraction;
  recorded: Quantity;
  sameObservation: boolean;
  relativeTolerancePercent: number;
  absoluteToleranceInBaseUnit: number;
}): EvidenceComparison {
  const { evidence, recorded, sameObservation, relativeTolerancePercent, absoluteToleranceInBaseUnit } = input;
  if (!sameObservation) return { status: 'review_required', reason: 'Confirm the photo refers to the same observation.' };
  if (evidence.readability !== 'clear' || evidence.visibleReading === null || !evidence.visibleUnit || evidence.visibleUnit === 'unknown') {
    return { status: 'review_required', reason: 'Reading or unit is not sufficiently visible.' };
  }
  const a = normalize(recorded);
  const b = normalize({ value: evidence.visibleReading, unit: evidence.visibleUnit });
  if (!a || !b || a.dimension !== b.dimension) return { status: 'review_required', reason: 'Invalid or incompatible quantities.' };
  if (!Number.isFinite(relativeTolerancePercent) || relativeTolerancePercent < 0 || relativeTolerancePercent > 100 ||
      !Number.isFinite(absoluteToleranceInBaseUnit) || absoluteToleranceInBaseUnit < 0) {
    return { status: 'review_required', reason: 'Comparison tolerance is not valid.' };
  }
  const absoluteDifference = Math.abs(a.value - b.value);
  const allowedDifference = Math.max(absoluteToleranceInBaseUnit, Math.abs(a.value) * (relativeTolerancePercent / 100));
  if (!Number.isFinite(absoluteDifference) || !Number.isFinite(allowedDifference)) {
    return { status: 'review_required', reason: 'Nonfinite difference.' };
  }
  const margin = 8 * Number.EPSILON * Math.max(Math.abs(a.value), Math.abs(b.value), allowedDifference);
  const consistent = absoluteDifference <= allowedDifference + margin;
  return {
    status: consistent ? 'consistent' : 'discrepancy',
    reason: consistent ? 'Recorded and extracted values agree within configured comparison tolerance.'
      : 'Recorded and extracted values differ; human review required.',
    absoluteDifference, allowedDifference,
  };
}

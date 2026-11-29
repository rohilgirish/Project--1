/**
 * LabTrace AI — Deterministic Scientific Mathematics Engine
 *
 * Implements Ohm's Law and numerical validation strictly without AI or heuristic approximation.
 * Mathematical definition: R (ohms) = 1000 * V (volts) / I (milliamps)
 */

export interface ResistanceCalculation {
  resistance: number | null;
  displayValue: string; // e.g. "219.78" or "—"
  isValid: boolean;
  error?: string;
}

/**
 * Calculates electrical resistance from voltage in volts and current in milliamps.
 *
 * @param voltageStr - Voltage in Volts (V)
 * @param currentStr - Current in Milliamps (mA)
 * @returns ResistanceCalculation with numeric value and display string
 */
export function calculateResistance(
  voltageStr: string | number | undefined | null,
  currentStr: string | number | undefined | null
): ResistanceCalculation {
  if (voltageStr === undefined || voltageStr === null || voltageStr === '' ||
      currentStr === undefined || currentStr === null || currentStr === '') {
    return { resistance: null, displayValue: '—', isValid: false };
  }

  const v = typeof voltageStr === 'number' ? voltageStr : Number(voltageStr.trim());
  const i = typeof currentStr === 'number' ? currentStr : Number(currentStr.trim());

  if (!Number.isFinite(v)) {
    return { resistance: null, displayValue: '—', isValid: false, error: 'Invalid voltage value' };
  }

  if (!Number.isFinite(i)) {
    return { resistance: null, displayValue: '—', isValid: false, error: 'Invalid current value' };
  }

  // Current must be strictly non-zero to avoid division by zero
  if (i === 0) {
    return { resistance: null, displayValue: '—', isValid: false, error: 'Current cannot be zero' };
  }

  // Scientific calculation: 1000 * V / I
  const r = (1000 * v) / i;

  if (!Number.isFinite(r)) {
    return { resistance: null, displayValue: '—', isValid: false, error: 'Calculated resistance is non-finite' };
  }

  return {
    resistance: r,
    displayValue: r.toFixed(2),
    isValid: true,
  };
}

/**
 * Calculates absolute delta and percentage error relative to a nominal resistance,
 * evaluated against the configured protocol tolerance.
 *
 * @param measuredR - Measured or computed resistance in ohms
 * @param nominalR - Protocol nominal resistance in ohms
 * @param tolerancePercent - Configured tolerance percentage from protocol snapshot (e.g. 5 for ±5%)
 */
export function calculateNominalDelta(
  measuredR: number,
  nominalR: number,
  tolerancePercent: number = 5
): { delta: number; percentError: number; withinTolerance: boolean } {
  if (!Number.isFinite(measuredR) || !Number.isFinite(nominalR) || nominalR <= 0) {
    return { delta: 0, percentError: 0, withinTolerance: false };
  }
  const delta = measuredR - nominalR;
  const percentError = (Math.abs(delta) / nominalR) * 100;
  return {
    delta,
    percentError,
    withinTolerance: percentError <= tolerancePercent,
  };
}

/**
 * Calculates mean resistance across an array of valid measurement pairs.
 */
export function calculateMeanResistance(
  measurements: Array<{ v: string; i: string }>
): { mean: number | null; validPairsCount: number } {
  const validResistances: number[] = [];

  for (const m of measurements) {
    const calc = calculateResistance(m.v, m.i);
    if (calc.isValid && calc.resistance !== null) {
      validResistances.push(calc.resistance);
    }
  }

  if (validResistances.length === 0) {
    return { mean: null, validPairsCount: 0 };
  }

  const sum = validResistances.reduce((acc, val) => acc + val, 0);
  return {
    mean: sum / validResistances.length,
    validPairsCount: validResistances.length,
  };
}

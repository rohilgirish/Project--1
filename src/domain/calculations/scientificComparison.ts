import type { ExperimentRun, Protocol } from '../models/types';
import { labCases, evaluateCase, type LabCase } from '../../features/labCatalog/cases';
import { calculateMeanResistance } from './scientificMath';
import { calculateCompleteness } from '../validation/deterministicRules';

export interface ScientificRunComparison {
  isSelfComparison: boolean;
  isCompatibleQuantity: boolean;
  incompatibilityReason?: string;
  quantityA: string;
  quantityB: string;
  unitA: string;
  unitB: string;
  formulaA: string;
  formulaB: string;
  protocolVersionA: string;
  protocolVersionB: string;
  sameProtocolVersion: boolean;
  sameCalculationModel: boolean;
  sameUnit: boolean;
  sameTemplate: boolean;
  meanA: number | null;
  meanB: number | null;
  validCountA: number;
  validCountB: number;
  targetA: number | null;
  targetB: number | null;
  comparativeDelta: number | null;
  relativePercentDelta: number | null;
  completenessA: { satisfied: number; total: number; percent: number | null };
  completenessB: { satisfied: number; total: number; percent: number | null };
  documentationDeltaPoints: number | null;
}

/**
 * Evaluates a single experiment run to extract its mean finite result,
 * valid observation count, reference target, formula, unit, and quantity name.
 */
export function extractRunEvaluationData(
  run: ExperimentRun,
  protocol?: Protocol,
  labCase?: LabCase
) {
  // Multidisciplinary trials
  if (labCase && run.trials && run.trials.length > 0) {
    const evals = run.trials.map((t) => evaluateCase(labCase, t));
    const validVals = evals
      .map((e) => e.value)
      .filter((v): v is number => v !== null && Number.isFinite(v));
    const mean = validVals.length > 0 ? validVals.reduce((sum, v) => sum + v, 0) / validVals.length : null;
    return {
      quantityName: labCase.title,
      unit: labCase.unit,
      formula: labCase.formula,
      target: labCase.target,
      mean,
      validCount: validVals.length,
      evals,
    };
  }

  // Generic runs with trials but custom protocol
  if (run.trials && run.trials.length > 0 && run.trialResults) {
    const validVals = run.trialResults
      .map((r) => r.value)
      .filter((v): v is number => v !== null && Number.isFinite(v));
    const mean = validVals.length > 0 ? validVals.reduce((sum, v) => sum + v, 0) / validVals.length : null;
    return {
      quantityName: run.title,
      unit: run.unit || protocol?.unit || '',
      formula: run.formula || protocol?.formula || '',
      target: run.target ?? (protocol?.target ?? null),
      mean,
      validCount: validVals.length,
      evals: run.trialResults,
    };
  }

  // Legacy Ohm resistor measurements
  if (run.measurements && run.measurements.length > 0) {
    const meanRes = calculateMeanResistance(run.measurements);
    return {
      quantityName: "Ohm's Law Resistance",
      unit: 'Ω',
      formula: 'R = V / I',
      target: protocol?.nominal ?? 220,
      mean: meanRes.mean,
      validCount: meanRes.validPairsCount,
      evals: [],
    };
  }

  return {
    quantityName: run.title,
    unit: run.unit || protocol?.unit || '',
    formula: run.formula || protocol?.formula || '',
    target: run.target ?? (protocol?.target ?? null),
    mean: null,
    validCount: 0,
    evals: [],
  };
}

/**
 * Production comparison function that rigorously assesses physical quantity compatibility,
 * calculation models, protocol versions, units, and relevant assumptions.
 *
 * Matching units or identical templates alone do NOT permit numerical comparison if
 * protocol versions, calculation models, schemas, or assumptions diverge.
 */
export function compareScientificRuns(
  runA: ExperimentRun,
  runB: ExperimentRun,
  protoA?: Protocol,
  protoB?: Protocol
): ScientificRunComparison {
  const effectiveProtoA = runA.protocolSnapshot || protoA;
  const effectiveProtoB = runB.protocolSnapshot || protoB;

  const caseA = runA.templateId ? labCases.find((c) => c.id === runA.templateId) : undefined;
  const caseB = runB.templateId ? labCases.find((c) => c.id === runB.templateId) : undefined;

  const evalA = extractRunEvaluationData(runA, effectiveProtoA, caseA);
  const evalB = extractRunEvaluationData(runB, effectiveProtoB, caseB);

  const isSelfComparison = runA.id === runB.id;

  const sameTemplate = Boolean(
    (caseA && caseB && caseA.id === caseB.id) ||
      (runA.templateId && runB.templateId && runA.templateId === runB.templateId)
  );

  const versionA = effectiveProtoA?.version || runA.protocolVersion || '1.0';
  const versionB = effectiveProtoB?.version || runB.protocolVersion || '1.0';
  const sameProtocolVersion = Boolean(
    runA.protocolId &&
      runB.protocolId &&
      runA.protocolId === runB.protocolId &&
      versionA === versionB
  );

  const unitA = evalA.unit.trim();
  const unitB = evalB.unit.trim();
  const sameUnit = Boolean(unitA && unitB && unitA === unitB);

  const formulaA = evalA.formula.trim();
  const formulaB = evalB.formula.trim();
  const sameCalculationModel = Boolean(formulaA && formulaB && formulaA === formulaB);

  // Field schema compatibility
  const fieldsA = runA.fields || effectiveProtoA?.fields || caseA?.fields || [];
  const fieldsB = runB.fields || effectiveProtoB?.fields || caseB?.fields || [];
  const sameFields =
    fieldsA.length === fieldsB.length && fieldsA.every((f, i) => f === fieldsB[i]);

  // Assumptions compatibility
  const formatAssumptions = (val: string | string[] | undefined): string => {
    if (!val) return '';
    return Array.isArray(val) ? val.join(';') : String(val);
  };
  const assumptionsA = formatAssumptions(runA.assumptions) || formatAssumptions(effectiveProtoA?.assumptions);
  const assumptionsB = formatAssumptions(runB.assumptions) || formatAssumptions(effectiveProtoB?.assumptions);
  const sameAssumptions = assumptionsA === assumptionsB;

  // Rigorous compatibility gating:
  // Requires compatible quantity identity, calculation model, scientific units,
  // protocol version, fields schema, and baseline assumptions.
  // Template identity NEVER bypasses protocol version or model divergence.
  let isCompatibleQuantity = false;
  let incompatibilityReason: string | undefined;

  if (isSelfComparison) {
    incompatibilityReason = 'Self-comparison: Both selections point to the same experiment run record.';
  } else if (!sameUnit) {
    incompatibilityReason = `Physical Unit Incompatibility: Run ${runA.id} measures ${unitA || 'unknown'} while Run ${runB.id} measures ${unitB || 'unknown'}. Cross-quantity arithmetic comparison is prohibited.`;
  } else if (!sameCalculationModel) {
    incompatibilityReason = `Calculation Model Incompatibility: Both runs share the unit "${unitA}", but evaluate different physical phenomena (${evalA.quantityName}: "${formulaA}" vs ${evalB.quantityName}: "${formulaB}"). Cross-model arithmetic comparison is prohibited.`;
  } else if (!sameProtocolVersion) {
    incompatibilityReason = `Protocol Version Baseline Mismatch: Protocols or versions differ (${runA.protocolId} v${versionA} vs ${runB.protocolId} v${versionB}). Numerical comparison requires an identical reference method.`;
  } else if (!sameFields) {
    incompatibilityReason = `Observation Field Schema Mismatch: Runs record different observation parameters.`;
  } else if (!sameAssumptions && assumptionsA && assumptionsB) {
    incompatibilityReason = `Underlying Assumptions Mismatch: Runs operate under differing baseline assumptions.`;
  } else {
    isCompatibleQuantity = true;
  }

  // Comparative delta calculation
  const canComputeDelta =
    isCompatibleQuantity &&
    evalA.mean !== null &&
    evalB.mean !== null &&
    Number.isFinite(evalA.mean) &&
    Number.isFinite(evalB.mean);

  const comparativeDelta = canComputeDelta ? evalA.mean! - evalB.mean! : null;
  const relativePercentDelta =
    canComputeDelta && evalB.mean !== 0 && evalB.mean !== null
      ? 100 * (comparativeDelta! / Math.abs(evalB.mean))
      : null;

  // Documentation completeness calculation
  const compA = calculateCompleteness(runA.checks || []);
  const compB = calculateCompleteness(runB.checks || []);
  const documentationDeltaPoints =
    compA.percent !== null && compB.percent !== null ? compA.percent - compB.percent : null;

  return {
    isSelfComparison,
    isCompatibleQuantity,
    incompatibilityReason,
    quantityA: evalA.quantityName,
    quantityB: evalB.quantityName,
    unitA,
    unitB,
    formulaA,
    formulaB,
    protocolVersionA: versionA,
    protocolVersionB: versionB,
    sameProtocolVersion,
    sameCalculationModel,
    sameUnit,
    sameTemplate,
    meanA: evalA.mean,
    meanB: evalB.mean,
    validCountA: evalA.validCount,
    validCountB: evalB.validCount,
    targetA: evalA.target,
    targetB: evalB.target,
    comparativeDelta: comparativeDelta !== null && Number.isFinite(comparativeDelta) ? comparativeDelta : null,
    relativePercentDelta:
      relativePercentDelta !== null && Number.isFinite(relativePercentDelta) ? relativePercentDelta : null,
    completenessA: { satisfied: compA.done, total: compA.total, percent: compA.percent },
    completenessB: { satisfied: compB.done, total: compB.total, percent: compB.percent },
    documentationDeltaPoints,
  };
}

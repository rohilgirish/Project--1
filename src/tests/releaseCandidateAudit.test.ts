import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { buildPassport, minimizePassport } from '../features/reports/passport';
import { readSavedRevision } from '../features/reports/useSavedRevision';
import { compareScientificRuns } from '../domain/calculations/scientificComparison';
import { labCases, evaluateCase } from '../features/labCatalog/cases';
import { LabTraceDatabase } from '../services/persistence/database';
import { computeContentHash } from '../services/persistence/blobUtils';
import type { ExperimentRun } from '../domain/models/types';

describe('Release Candidate Verification Audit Suite', () => {
  let testDb: LabTraceDatabase;

  beforeEach(() => {
    testDb = new LabTraceDatabase(`AuditTestDb_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`);
  });

  afterEach(async () => {
    await testDb.delete();
  });

  describe('P0: Multidisciplinary Passport Calculations & Cloud Minimization', () => {
    it('supports finite signed results including zero, negative, and positive values', () => {
      const now = new Date().toISOString();

      // Zero value
      const zeroPassport = buildPassport({
        runId: 'LT-TEST-0',
        runRevisionId: 'REV-LT-TEST-0-1',
        protocolVersionId: 'PV-P-TEST-v1.0',
        checks: [{ id: 'C1', satisfied: true }],
        trials: [
          { consistency: 'within_tolerance', value: 0 },
          { consistency: 'within_tolerance', value: 0 },
        ],
        findings: [],
        evidenceIds: [],
        quantityName: 'Net Force Balance',
        unit: 'N',
        calculationModel: 'F = m * a',
        referenceValue: 0,
        tolerance: 0.1,
        toleranceKind: 'absolute',
        createdAt: now,
      });

      expect(zeroPassport.measurements.meanResult).toBe(0);
      expect(zeroPassport.quantity.name).toBe('Net Force Balance');
      expect(zeroPassport.quantity.unit).toBe('N');
      expect(zeroPassport.measurements.valid).toBe(2);

      // Negative value (e.g. exothermic enthalpy change)
      const negativePassport = buildPassport({
        runId: 'LT-TEST-NEG',
        runRevisionId: 'REV-LT-TEST-NEG-1',
        protocolVersionId: 'PV-P-CHEM-v1.0',
        checks: [{ id: 'C1', satisfied: true }],
        trials: [
          { consistency: 'within_tolerance', value: -25.4 },
          { consistency: 'within_tolerance', value: -24.6 },
        ],
        findings: [],
        evidenceIds: [],
        quantityName: 'Enthalpy of Reaction',
        unit: 'kJ/mol',
        calculationModel: 'ΔH = q / n',
        referenceValue: -25.0,
        tolerance: 5,
        toleranceKind: 'percent',
        createdAt: now,
      });

      expect(negativePassport.measurements.meanResult).toBeCloseTo(-25.0, 1);
      expect(negativePassport.quantity.name).toBe('Enthalpy of Reaction');
      expect(negativePassport.quantity.unit).toBe('kJ/mol');
      expect(negativePassport.quantity.toleranceKind).toBe('percent');

      // Positive value
      const positivePassport = buildPassport({
        runId: 'LT-TEST-POS',
        runRevisionId: 'REV-LT-TEST-POS-2',
        protocolVersionId: 'PV-P-LAB-001-v1.0',
        checks: [{ id: 'C1', satisfied: true }],
        trials: [
          { consistency: 'within_tolerance', value: 9.81 },
          { consistency: 'within_tolerance', value: 9.79 },
        ],
        findings: [],
        evidenceIds: [],
        quantityName: 'Acceleration due to Gravity',
        unit: 'm/s²',
        calculationModel: 'g = 4 * π² * L / T²',
        referenceValue: 9.80665,
        tolerance: 1,
        toleranceKind: 'percent',
        createdAt: now,
      });

      expect(positivePassport.measurements.meanResult).toBeCloseTo(9.8, 1);
      expect(positivePassport.quantity.name).toBe('Acceleration due to Gravity');
      expect(positivePassport.quantity.unit).toBe('m/s²');
      expect(positivePassport.quantity.calculationModel).toBe('g = 4 * π² * L / T²');
    });

    it('minimizePassport outputs strictly counts-only without raw measurements or numeric aggregates', () => {
      const now = new Date().toISOString();
      const passport = buildPassport({
        runId: 'LT-100',
        runRevisionId: 'REV-LT-100-3',
        protocolVersionId: 'PV-P-LAB-045-v1.0',
        checks: [{ id: 'C1', satisfied: true }],
        trials: [
          { consistency: 'within_tolerance', value: 105.2 },
          { consistency: 'outside_tolerance', value: 180.0 },
          { consistency: 'review_required', value: null },
        ],
        findings: [],
        evidenceIds: [],
        referenceValue: 100,
        tolerance: 10,
        toleranceKind: 'percent',
        quantityName: 'Thermal Output',
        unit: 'W',
        calculationModel: 'Q = m * c * ΔT',
        createdAt: now,
      });

      const minimized = minimizePassport(passport);

      // Verify minimized payload contains derived counts and identity metadata
      expect(minimized.measurements.total).toBe(3);
      expect(minimized.measurements.valid).toBe(2);
      expect(minimized.measurements.withinTolerance).toBe(1);
      expect(minimized.measurements.outsideTolerance).toBe(1);
      expect(minimized.measurements.needsReview).toBe(1);
      expect(minimized.measurements.quantityName).toBe('Thermal Output');
      expect(minimized.measurements.unit).toBe('W');

      // Strictly ensure raw measurements and aggregates are omitted
      const measurementKeys = Object.keys(minimized.measurements);
      expect(measurementKeys).not.toContain('rawMeasurements');
      expect(measurementKeys).not.toContain('meanResult');
      expect(measurementKeys).not.toContain('meanResistanceOhm');
      expect(measurementKeys).not.toContain('target');
      expect(measurementKeys).not.toContain('evaluations');
      expect(measurementKeys).not.toContain('trials');
    });
  });

  describe('P0: Saved-Revision Integrity & Invalidation', () => {
    it('invalidates saved revision snapshot when generic trials or observation data are edited', async () => {
      const now = new Date().toISOString();
      const baseRun: ExperimentRun = {
        id: 'LT-TEST-REV',
        protocolId: 'LAB-001',
        protocolVersion: '1.0',
        title: 'Pendulum gravity calibration',
        created: now,
        updated: now,
        status: 'Draft',
        resistor: '',
        settings: 'String length = 1.0 m',
        notes: 'Calibrated stopwatch',
        measurements: [],
        evidence: [],
        findings: [],
        reviews: [],
        checks: [],
        templateId: 'LAB-001',
        formula: 'g = 4π²L / T²',
        unit: 'm/s²',
        target: 9.81,
        tolerance: 5,
        toleranceKind: 'percent',
        fields: ['Length (m)', 'Period (s)'],
        trials: [
          ['0.8', '1.794'],
          ['0.6', '1.554'],
          ['0.4', '1.269'],
        ],
      };

      // Persist snapshot and revision in testDb
      const contentHash = await computeContentHash(JSON.stringify(baseRun));
      await testDb.runs.put({
        id: baseRun.id,
        title: baseRun.title,
        discipline: 'Physics',
        protocolId: baseRun.protocolId,
        protocolVersionId: `PV-${baseRun.protocolId}-v${baseRun.protocolVersion}`,
        revisionNumber: 1,
        createdAt: now,
        updatedAt: now,
        status: baseRun.status,
        resistor: baseRun.resistor,
        settings: baseRun.settings,
        notes: baseRun.notes,
        templateId: baseRun.templateId,
        formula: baseRun.formula,
        target: baseRun.target,
        tolerance: baseRun.tolerance,
        toleranceKind: baseRun.toleranceKind,
        unit: baseRun.unit,
        fields: baseRun.fields,
        trials: baseRun.trials,
      });

      await testDb.runRevisions.put({
        id: `REV-${baseRun.id}-1`,
        runId: baseRun.id,
        revisionNumber: 1,
        contentHash,
        createdAt: now,
        snapshot: baseRun,
      });

      // Verify that unmodified run returns the revision
      const rev1 = await readSavedRevision(baseRun, testDb);
      expect(rev1).not.toBeNull();
      expect(rev1?.id).toBe('REV-LT-TEST-REV-1');

      // Tamper with a single observation cell in trials
      const tamperedRun: ExperimentRun = {
        ...baseRun,
        trials: [
          ['0.8', '1.794'],
          ['0.6', '1.850'], // tampered value
          ['0.4', '1.269'],
        ],
      };

      // Invalidation gate: readSavedRevision must detect the modification and return null
      const tamperedResult = await readSavedRevision(tamperedRun, testDb);
      expect(tamperedResult).toBeNull();
    });
  });

  describe('P0: Scientific Run Comparison Logic', () => {
    it('prohibits numerical comparison between experiments sharing units but differing in calculation model', () => {
      // LAB-002: Spring stiffness Hooke's law: k = F / x (unit: N/m)
      const springRun: ExperimentRun = {
        id: 'LT-010',
        protocolId: 'P-LAB-002',
        protocolVersion: '1.0',
        title: 'Spring stiffness and Hooke’s law',
        created: '2026-11-30T10:00:00Z',
        updated: '2026-11-30T10:00:00Z',
        status: 'Draft',
        resistor: '',
        settings: '',
        notes: '',
        measurements: [],
        evidence: [],
        findings: [],
        reviews: [],
        checks: [],
        templateId: 'LAB-002',
        formula: 'k = F / x',
        unit: 'N/m',
        target: 100,
        tolerance: 5,
        toleranceKind: 'percent',
        trials: [['2.0', '0.02']],
      };

      // LAB-049: Surface tension: γ = F / (2L) (unit: N/m)
      const surfaceTensionRun: ExperimentRun = {
        id: 'LT-020',
        protocolId: 'P-LAB-049',
        protocolVersion: '1.0',
        title: 'Surface tension',
        created: '2026-11-30T10:00:00Z',
        updated: '2026-11-30T10:00:00Z',
        status: 'Draft',
        resistor: '',
        settings: '',
        notes: '',
        measurements: [],
        evidence: [],
        findings: [],
        reviews: [],
        checks: [],
        templateId: 'LAB-049',
        formula: 'γ = F / (2L)',
        unit: 'N/m',
        target: 0.0728,
        tolerance: 5,
        toleranceKind: 'percent',
        trials: [['0.00728', '0.05']],
      };

      const comparison = compareScientificRuns(springRun, surfaceTensionRun);

      // Both experiments share the same unit: 'N/m'
      expect(comparison.sameUnit).toBe(true);
      // But differing calculation models and templates
      expect(comparison.sameCalculationModel).toBe(false);
      expect(comparison.sameTemplate).toBe(false);
      // Direct comparison is PROHIBITED
      expect(comparison.isCompatibleQuantity).toBe(false);
      expect(comparison.incompatibilityReason).toBeDefined();
      expect(comparison.comparativeDelta).toBeNull();
      expect(comparison.relativePercentDelta).toBeNull();
      // Documentation completeness can still be evaluated
      expect(comparison.documentationDeltaPoints).not.toBeNull();
    });

    it('rejects self-comparison when comparing a run to itself', () => {
      const run: ExperimentRun = {
        id: 'LT-030',
        protocolId: 'P-001',
        protocolVersion: '1.0',
        title: 'Verification of Ohm’s law',
        created: '2026-11-30T10:00:00Z',
        updated: '2026-11-30T10:00:00Z',
        status: 'Draft',
        resistor: '220',
        settings: '',
        notes: '',
        measurements: [{ id: 'm1', v: '2.2', i: '0.01' }],
        evidence: [],
        findings: [],
        reviews: [],
        checks: [],
      };

      const comparison = compareScientificRuns(run, run);
      expect(comparison.isSelfComparison).toBe(true);
      expect(comparison.isCompatibleQuantity).toBe(false);
      expect(comparison.comparativeDelta).toBeNull();
    });

    it('permits numerical comparison between compatible runs sharing identical template and model', () => {
      const run1: ExperimentRun = {
        id: 'LT-041',
        protocolId: 'P-LAB-045',
        protocolVersion: '1.0',
        title: 'Thermal Exchange Run 1',
        created: '2026-11-30T10:00:00Z',
        updated: '2026-11-30T10:00:00Z',
        status: 'Draft',
        resistor: '',
        settings: '',
        notes: '',
        measurements: [],
        evidence: [],
        findings: [],
        reviews: [],
        checks: [],
        templateId: 'LAB-045',
        formula: 'Q = m * c * ΔT',
        unit: 'W',
        target: 2000,
        trials: [['0.1', '10.0', '0.2', '5.0']],
      };

      const run2: ExperimentRun = {
        id: 'LT-042',
        protocolId: 'P-LAB-045',
        protocolVersion: '1.0',
        title: 'Thermal Exchange Run 2',
        created: '2026-11-30T10:00:00Z',
        updated: '2026-11-30T10:00:00Z',
        status: 'Draft',
        resistor: '',
        settings: '',
        notes: '',
        measurements: [],
        evidence: [],
        findings: [],
        reviews: [],
        checks: [],
        templateId: 'LAB-045',
        formula: 'Q = m * c * ΔT',
        unit: 'W',
        target: 2000,
        trials: [['0.1', '10.0', '0.2', '5.0']],
      };

      const comparison = compareScientificRuns(run1, run2);
      expect(comparison.isSelfComparison).toBe(false);
      expect(comparison.isCompatibleQuantity).toBe(true);
      expect(comparison.sameTemplate).toBe(true);
      expect(comparison.comparativeDelta).toBe(0);
    });
  });

  describe('P0: Experiment Identity Separation', () => {
    it('LAB-001 is strictly Pendulum gravity calibration and does not alias Ohm’s law', () => {
      const lab001 = labCases.find((c) => c.id === 'LAB-001');
      expect(lab001).toBeDefined();
      expect(lab001?.title).toContain('gravity');
      expect(lab001?.formula).toBe('g = 4π²L / T²');
      expect(lab001?.unit).toBe('m/s²');
      expect(lab001?.fields).toContain('Length (m)');

      // Evaluate case with valid baseline trial
      const result = evaluateCase(lab001!, ['0.8', '1.794']);
      expect(result.status).toBe('within');
      expect(result.value).toBeCloseTo(9.81, 1);
    });
  });
});

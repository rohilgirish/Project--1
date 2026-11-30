import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { labCases, evaluateCase, initialTrials } from '../features/labCatalog/cases';
import { createSeedWorkspace } from '../domain/models/seed';
import { SCIENTIFIC_DISCIPLINES, getDisciplineFilterOptions, type ExperimentRun } from '../domain/models/types';
import { LabTraceDatabase } from '../services/persistence/database';
import { IndexedDbAdapter } from '../services/persistence/indexedDbAdapter';
import { readSavedRevision } from '../features/reports/useSavedRevision';
import { buildPassport } from '../features/reports/passport';
import { compareScientificRuns } from '../domain/calculations/scientificComparison';
import { generateRunFindings, runDeterministicChecks } from '../domain/validation/deterministicRules';

describe('Full 100-Template Multidisciplinary Integration & Revision Verification', () => {
  let db: LabTraceDatabase;
  let adapter: IndexedDbAdapter;

  beforeEach(() => {
    localStorage.clear();
    db = new LabTraceDatabase(`FullCatDb_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
    adapter = new IndexedDbAdapter(db);
  });

  afterEach(async () => {
    await db.delete();
    localStorage.clear();
  });

  it('exposes all 9 canonical scientific disciplines for filter dropdowns', () => {
    const opts = getDisciplineFilterOptions(['Physics']);
    expect(SCIENTIFIC_DISCIPLINES.length).toBe(9);
    for (const d of SCIENTIFIC_DISCIPLINES) {
      expect(opts).toContain(d);
    }
    expect(opts).toContain('Physics');
  });

  it('verifies all 100 experiment templates have matching protocols, deterministic evaluation, run creation, and comparison compatibility', () => {
    const seed = createSeedWorkspace();
    expect(labCases.length).toBe(100);

    for (const c of labCases) {
      const proto = seed.protocols.find((p) => p.id === `P-${c.id}`);
      expect(proto, `Missing protocol for ${c.id}`).toBeDefined();
      expect(proto?.templateId).toBe(c.id);
      expect(proto?.discipline).toBe(c.discipline);

      const trials = initialTrials(c);
      expect(trials.length).toBe(3);

      const evals = trials.map((row) => evaluateCase(c, row));
      expect(evals.length).toBe(3);

      const runA: ExperimentRun = {
        id: `LT-TEST-${c.id}-A`,
        protocolId: proto!.id,
        protocolVersion: proto!.version,
        protocolSnapshot: proto,
        title: c.title,
        created: '2026-11-30T10:00:00.000Z',
        updated: '2026-11-30T10:00:00.000Z',
        status: 'Draft',
        resistor: '',
        settings: '',
        notes: c.note,
        measurements: [],
        evidence: [],
        findings: [],
        reviews: [],
        checks: [],
        templateId: c.id,
        discipline: c.discipline,
        formula: c.formula,
        unit: c.unit,
        target: c.target,
        tolerance: c.tolerance,
        toleranceKind: c.toleranceKind,
        fields: c.fields,
        trials,
        assumptions: c.note,
      };
      runA.findings = generateRunFindings(runA);
      runA.checks = runDeterministicChecks(runA, proto);

      const runB: ExperimentRun = { ...runA, id: `LT-TEST-${c.id}-B` };
      const cmp = compareScientificRuns(runA, runB, proto, proto);
      expect(cmp.isCompatibleQuantity, `Compatible comparison failed for ${c.id}: ${cmp.incompatibilityReason}`).toBe(true);
    }
  });

  it('persists newly created multidisciplinary runs and passes strict saved revision & passport verification', async () => {
    const loaded = await adapter.loadWorkspace();
    const lab045 = labCases.find((c) => c.id === 'LAB-045')!;
    const proto = loaded.protocols.find((p) => p.id === 'P-LAB-045')!;

    const newRun: ExperimentRun = {
      id: 'LT-003',
      protocolId: proto.id,
      protocolVersion: proto.version,
      protocolSnapshot: proto,
      title: lab045.title,
      created: '2026-11-30T12:00:00.000Z',
      updated: '2026-11-30T12:00:00.000Z',
      status: 'Draft',
      resistor: '',
      settings: 'Steady-state flow',
      notes: 'Thermal balance verification run',
      measurements: [],
      evidence: [
        {
          id: 'E-001',
          name: 'Thermal bench note',
          type: 'text/plain',
          text: 'Recorded 3 trials',
          step: 'S4',
          created: '2026-11-30T12:00:00.000Z',
          runId: 'LT-003',
          templateId: 'LAB-045',
        },
      ],
      findings: [],
      reviews: [],
      checks: [],
      templateId: 'LAB-045',
      discipline: lab045.discipline,
      formula: lab045.formula,
      unit: lab045.unit,
      target: lab045.target,
      tolerance: lab045.tolerance,
      toleranceKind: lab045.toleranceKind,
      fields: lab045.fields,
      trials: initialTrials(lab045),
      assumptions: lab045.note,
    };
    newRun.findings = generateRunFindings(newRun);
    newRun.checks = runDeterministicChecks(newRun, proto);

    await adapter.saveWorkspace({
      ...loaded,
      runs: [newRun, ...loaded.runs],
    });

    const reloaded = await adapter.loadWorkspace();
    const savedRun = reloaded.runs.find((r) => r.id === 'LT-003')!;
    expect(savedRun).toBeDefined();
    expect(savedRun.templateId).toBe('LAB-045');

    const revision = await readSavedRevision(savedRun, db);
    expect(revision).not.toBeNull();
    expect(revision!.runId).toBe('LT-003');

    const passport = buildPassport({
      runId: savedRun.id,
      runRevisionId: revision!.id,
      protocolVersionId: `PV-${savedRun.protocolId}-v${savedRun.protocolVersion}`,
      createdAt: revision!.createdAt,
      checks: runDeterministicChecks(savedRun, proto).map((c) => ({ id: c.id, satisfied: c.ok })),
      trials: savedRun.trials!.map((t) => {
        const ev = evaluateCase(lab045, t);
        return {
          value: ev.value,
          consistency: ev.status === 'within' ? 'within_tolerance' : ev.status === 'outside' ? 'outside_tolerance' : 'incomplete',
        };
      }),
      findings: savedRun.findings.map((f) => ({ id: f.id, status: f.status, evidenceIds: f.evidenceIds || [] })),
      evidenceIds: savedRun.evidence.map((e) => e.id),
      quantityName: lab045.title,
      unit: lab045.unit,
      calculationModel: lab045.formula,
      referenceValue: lab045.target,
      tolerance: lab045.tolerance,
      toleranceKind: lab045.toleranceKind,
    });
    expect(passport.quantity.name).toBe('Heat exchanger energy imbalance');
    expect(passport.quantity.unit).toBe('W');

    // Unsaved modification must fail revision verification (fail-closed)
    const dirtyRun: ExperimentRun = { ...savedRun, notes: 'Unsaved local edit' };
    const dirtyRev = await readSavedRevision(dirtyRun, db);
    expect(dirtyRev).toBeNull();
  });
});

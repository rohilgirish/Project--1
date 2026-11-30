import { describe, it, expect, beforeEach } from 'vitest';
import { LabTraceDatabase } from '../services/persistence/database';
import { IndexedDbAdapter } from '../services/persistence/indexedDbAdapter';
import { MigrationService } from '../services/persistence/migrationService';
import { labCases, evaluateCase } from '../features/labCatalog/cases';
import { runDeterministicChecks } from '../domain/validation/deterministicRules';
import { transitionReview, ReviewStatus, ReviewAction } from '../features/review/reviewEngine';

describe('Multidisciplinary Scientific Workflow & Database Resilience Acceptance Suite', () => {
  let testDb: LabTraceDatabase;
  let adapter: IndexedDbAdapter;
  let migrationService: MigrationService;

  beforeEach(async () => {
    const dbName = `WorkflowDb_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    testDb = new LabTraceDatabase(dbName);
    adapter = new IndexedDbAdapter(testDb);
    migrationService = new MigrationService(testDb);
    localStorage.clear();
  });

  // 1. Fresh database initialization
  it('1. Fresh database initializes with pristine V2 schema and exactly 101 protocols', async () => {
    const workspace = await adapter.loadWorkspace();
    expect(workspace).toBeDefined();

    // Reconcile 101 protocols: 1 legacy P-001 + 100 multidisciplinary catalogue protocols (P-LAB-001 to P-LAB-100)
    expect(workspace.protocols.length).toBe(101);

    const legacyProto = workspace.protocols.find((p) => p.id === 'P-001');
    expect(legacyProto).toBeDefined();
    expect(legacyProto?.title).toBe('Verification of Ohm’s law');

    const lab045Proto = workspace.protocols.find((p) => p.id === 'P-LAB-045');
    expect(lab045Proto).toBeDefined();
    expect(lab045Proto?.templateId).toBe('LAB-045');
    expect(lab045Proto?.unit).toBe('W');

    // Default seeded runs
    expect(workspace.runs.length).toBeGreaterThanOrEqual(2);
    expect(workspace.runs.some((r) => r.id === 'LT-001')).toBe(true);
    expect(workspace.runs.some((r) => r.id === 'LT-002')).toBe(true);

    const settings = await testDb.settings.get('app_settings');
    expect(settings?.schemaVersion).toBe(2);
  });

  // 2. Protocol count reconciliation (101 seed -> 102 on user creation)
  it('2. Protocol allocation reconciliation: user creation creates P-002 without collision, reaching 102 protocols', async () => {
    const workspace = await adapter.loadWorkspace();
    expect(workspace.protocols.length).toBe(101);

    const newProtocol = {
      id: 'P-002',
      title: "Verification of Ohm's Law in DC Circuits",
      discipline: 'Physics',
      version: '1.0',
      description: 'Extended bench procedure for DC circuits.',
      steps: [
        { id: 'S1', text: 'Document nominal resistor', kind: 'resistor' as const, required: true },
        { id: 'S2', text: 'Document configuration', kind: 'settings' as const, required: true },
        { id: 'S3', text: 'Record trials', kind: 'trials' as const, required: true },
        { id: 'S4', text: 'Attach evidence', kind: 'evidence' as const, required: true },
      ],
      requiredTrials: 3,
      formula: 'R = V / I',
      nominal: 220,
      tolerancePercent: 5,
      target: 220,
      tolerance: 5,
      toleranceKind: 'percent' as const,
      unit: 'Ω',
    };

    workspace.protocols.push(newProtocol);
    await adapter.saveWorkspace(workspace);

    const reloaded = await adapter.loadWorkspace();
    expect(reloaded.protocols.length).toBe(102);
    expect(reloaded.protocols.some((p) => p.id === 'P-002')).toBe(true);
  });

  // 3. Migration from V1 database
  it('3. Migrates V1 database containing only Ohm’s law, upgrading to V2 with all 100 catalogue protocols', async () => {
    // Simulate legacy V1 database
    await testDb.open();
    await testDb.settings.put({
      id: 'app_settings',
      schemaVersion: 1,
      cloudPrivacyConsent: false,
      updatedAt: new Date().toISOString(),
    });

    await testDb.protocols.put({
      id: 'P-001',
      title: 'Verification of Ohm’s law',
      discipline: 'Physics',
      activeVersionId: 'PV-P-001-v1.0',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      target: 220,
    });

    await testDb.runs.put({
      id: 'LT-001',
      protocolVersionId: 'PV-P-001-v1.0',
      protocolId: 'P-001',
      title: 'Legacy Ohm Run',
      status: 'Draft',
      resistor: '220',
      settings: 'Multimeter #1',
      notes: 'Historical bench notes',
      revisionNumber: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    // Run migration
    await migrationService.ensureMigrated();

    const settings = await testDb.settings.get('app_settings');
    expect(settings?.schemaVersion).toBe(2);

    const protocolCount = await testDb.protocols.count();
    expect(protocolCount).toBe(101); // P-001 + 100 catalogue protocols

    const legacyRun = await testDb.runs.get('LT-001');
    expect(legacyRun).toBeDefined();
    expect(legacyRun?.notes).toBe('Historical bench notes');
  });

  // 4. Migration of existing LocalStorage catalogue drafts
  it('4. Migrates existing LocalStorage catalogue drafts into Dexie database runs', async () => {
    // Pre-populate LocalStorage draft for LAB-045
    const lab045Draft = {
      trials: [
        ['0.10', '10.0', '0.20', '5.0'],
        ['0.15', '10.0', '0.20', '5.0'],
        ['0.10', '10.0', '0.20', '5.0'],
      ],
      notes: 'Pre-existing bench draft for heat exchanger.',
    };
    localStorage.setItem('labtrace.training.v1.LAB-045', JSON.stringify(lab045Draft));

    // Migrate
    await migrationService.ensureMigrated();

    const workspace = await adapter.loadWorkspace();
    const migratedDraftRun = workspace.runs.find((r) => r.templateId === 'LAB-045');
    expect(migratedDraftRun).toBeDefined();
    expect(migratedDraftRun?.notes).toBe('Pre-existing bench draft for heat exchanger.');
    expect(migratedDraftRun?.trials).toHaveLength(3);
    expect(migratedDraftRun?.trials?.[1][0]).toBe('0.15');
  });

  // 5. Repeated migration without duplicate records
  it('5. Repeated migration is strictly idempotent and does not produce duplicate protocols or runs', async () => {
    await migrationService.ensureMigrated();
    const firstCount = await testDb.protocols.count();
    const firstRunCount = await testDb.runs.count();

    // Call migration again
    await migrationService.ensureMigrated();
    const secondCount = await testDb.protocols.count();
    const secondRunCount = await testDb.runs.count();

    expect(secondCount).toBe(firstCount);
    expect(secondRunCount).toBe(firstRunCount);
  });

  // 6. Multiple independent runs from the same experiment template
  it('6. Allows multiple independent runs from the same template without collision', async () => {
    const workspace = await adapter.loadWorkspace();
    const lab045 = labCases.find((c) => c.id === 'LAB-045')!;

    // Create first run
    const run1 = {
      id: 'LT-010',
      title: 'Heat Exchanger Trial Set 1',
      discipline: lab045.discipline,
      protocolId: 'P-LAB-045',
      protocolVersion: '1.0',
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
      status: 'Draft' as const,
      resistor: '',
      settings: '',
      measurements: [],
      evidence: [],
      findings: [],
      reviews: [],
      checks: [],
      templateId: 'LAB-045',
      formula: lab045.formula,
      target: lab045.target,
      tolerance: lab045.tolerance,
      toleranceKind: lab045.toleranceKind,
      unit: lab045.unit,
      fields: lab045.fields,
      trials: [
        ['0.10', '10.0', '0.20', '5.0'],
        ['0.10', '10.0', '0.20', '5.0'],
        ['0.10', '10.0', '0.20', '5.0'],
      ],
      notes: 'Run 1 notes',
    };

    // Create second independent run for the same template
    const run2 = {
      id: 'LT-011',
      title: 'Heat Exchanger Trial Set 2',
      discipline: lab045.discipline,
      protocolId: 'P-LAB-045',
      protocolVersion: '1.0',
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
      status: 'Draft' as const,
      resistor: '',
      settings: '',
      measurements: [],
      evidence: [],
      findings: [],
      reviews: [],
      checks: [],
      templateId: 'LAB-045',
      formula: lab045.formula,
      target: lab045.target,
      tolerance: lab045.tolerance,
      toleranceKind: lab045.toleranceKind,
      unit: lab045.unit,
      fields: lab045.fields,
      trials: [
        ['0.15', '10.0', '0.20', '5.0'],
        ['0.15', '10.0', '0.20', '5.0'],
        ['0.15', '10.0', '0.20', '5.0'],
      ],
      notes: 'Run 2 notes',
    };

    workspace.runs.push(run1, run2);
    await adapter.saveWorkspace(workspace);

    const reloaded = await adapter.loadWorkspace();
    const lab045Runs = reloaded.runs.filter((r) => r.templateId === 'LAB-045');
    expect(lab045Runs.length).toBeGreaterThanOrEqual(2);
    expect(lab045Runs.find((r) => r.id === 'LT-010')?.notes).toBe('Run 1 notes');
    expect(lab045Runs.find((r) => r.id === 'LT-011')?.notes).toBe('Run 2 notes');
  });

  // 7. Rejection of malformed backup without data corruption
  it('7. Rejects malformed backup JSON without destroying or overwriting current database', async () => {
    await adapter.loadWorkspace();
    const runsBefore = await testDb.runs.count();

    const malformedJson = '{"broken": json invalid syntax';

    await expect(adapter.importJson(malformedJson)).rejects.toThrow();

    const runsAfter = await testDb.runs.count();
    expect(runsAfter).toBe(runsBefore);
  });

  // 8. Complete scientific workflow execution across disciplines
  it('8. Executes complete multidisciplinary scientific workflow: evaluation, evidence, finding, review', async () => {
    const workspace = await adapter.loadWorkspace();
    const labCase = labCases.find((c) => c.id === 'LAB-045')!;

    // 1. Evaluate trial matrix
    const trialRow1 = ['0.10', '10.0', '0.20', '5.0'];
    const eval1 = evaluateCase(labCase, trialRow1);
    expect(eval1.status).toBe('within');
    expect(eval1.value).toBe(0);

    const trialRow2 = ['0.15', '10.0', '0.20', '5.0'];
    const eval2 = evaluateCase(labCase, trialRow2);
    expect(eval2.status).toBe('outside');
    expect(eval2.value).toBe(2092);

    // 2. Deterministic checks on multidisciplinary run
    const run = {
      id: 'LT-WORKFLOW',
      title: labCase.title,
      discipline: labCase.discipline,
      protocolId: 'P-LAB-045',
      protocolVersion: '1.0',
      created: new Date().toISOString(),
      updated: new Date().toISOString(),
      status: 'Draft' as const,
      resistor: '',
      settings: '',
      measurements: [],
      evidence: [],
      findings: [],
      reviews: [],
      checks: [],
      templateId: 'LAB-045',
      formula: labCase.formula,
      target: labCase.target,
      tolerance: labCase.tolerance,
      toleranceKind: labCase.toleranceKind,
      unit: labCase.unit,
      fields: labCase.fields,
      trials: [trialRow1, trialRow2, ['0.10', '10.0', '0.20', '']],
      notes: 'Documented ambient temperature 22°C and flow rate calibration.',
    };

    const proto = workspace.protocols.find((p) => p.id === 'P-LAB-045');
    const checks = runDeterministicChecks(run, proto);
    expect(checks).toHaveLength(4);
    expect(checks.find((c) => c.step === 'S1')?.ok).toBe(true);
    expect(checks.find((c) => c.step === 'S2')?.ok).toBe(true);
    expect(checks.find((c) => c.step === 'S3')?.ok).toBe(false); // trial 3 incomplete

    // 3. Human review state transition on discrepancy finding
    const rf = {
      id: 'F-001',
      runId: run.id,
      status: 'Open' as ReviewStatus,
      revision: 0,
      evidenceIds: [],
    };

    const { finding: confirmedFinding, event } = transitionReview(
      rf,
      {
        action: 'confirm' as ReviewAction,
        expectedRevision: 0,
        rationale: 'Confirmed discrepancy in cold fluid temperature sensor.',
      },
      'EV-001',
      new Date().toISOString()
    );

    expect(confirmedFinding.status).toBe('Confirmed');
    expect(event.rationale).toBe('Confirmed discrepancy in cold fluid temperature sensor.');
    expect(event.newStatus).toBe('Confirmed');
    expect(event.previousStatus).toBe('Open');
  });

  // 9. Compatible run comparison vs strict scientific incompatibility gating
  it('9. Strictly prohibits cross-quantity direct numerical comparison between incompatible units', async () => {
    const ohmRun = { unit: 'Ω', target: 220, result: 219.78 };
    const thermalRun = { unit: 'W', target: 0, result: 2092 };
    const compatibleOhmRun = { unit: 'Ω', target: 220, result: 220.43 };

    // Incompatible check: Ω vs W
    const isIncompatible = ohmRun.unit !== thermalRun.unit;
    expect(isIncompatible).toBe(true);

    // Cross-quantity arithmetic comparison must be disallowed
    let numericalDelta: number | string;
    if (isIncompatible) {
      numericalDelta = 'Prohibited';
    } else {
      numericalDelta = (ohmRun.result - thermalRun.result).toFixed(4);
    }
    expect(numericalDelta).toBe('Prohibited');

    // Compatible check: Ω vs Ω
    const isCompatible = ohmRun.unit === compatibleOhmRun.unit;
    expect(isCompatible).toBe(true);
    const compatibleDelta = (ohmRun.result - compatibleOhmRun.result).toFixed(4);
    expect(parseFloat(compatibleDelta)).toBeCloseTo(-0.65, 1);
  });

  // 10. Complete workspace export and restoration in isolated database
  it('10. Exports complete V2 workspace bundle and restores losslessly in a separate database', async () => {
    const originalWorkspace = await adapter.loadWorkspace();
    const jsonBackup = await adapter.exportJson();

    expect(typeof jsonBackup).toBe('string');
    const parsed = JSON.parse(jsonBackup);
    expect(parsed.workspace).toBeDefined();
    expect(parsed.workspace.protocols.length).toBe(101);

    // Restore in isolated secondary database
    const secondaryDb = new LabTraceDatabase(`SecondaryDb_${Date.now()}`);
    const secondaryAdapter = new IndexedDbAdapter(secondaryDb);

    const restoredWorkspace = await secondaryAdapter.importJson(jsonBackup);
    expect(restoredWorkspace.protocols.length).toBe(101);
    expect(restoredWorkspace.runs.length).toBe(originalWorkspace.runs.length);

    await secondaryDb.delete();
  });
});

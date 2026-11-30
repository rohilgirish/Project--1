import { describe, it, expect, beforeEach } from 'vitest';
import { LabTraceDatabase } from '../services/persistence/database';
import { IndexedDbAdapter } from '../services/persistence/indexedDbAdapter';
import { MigrationService } from '../services/persistence/migrationService';
import { computeContentHash, dataUrlToBlob } from '../services/persistence/blobUtils';
import { createSeedWorkspace } from '../domain/models/seed';
import { ExperimentRun } from '../domain/models/types';

describe('Phase 3 Hardening & Issue #3 Remediation Suite', () => {
  let testDb: LabTraceDatabase;
  let adapter: IndexedDbAdapter;

  beforeEach(() => {
    const dbName = `HardeningDb_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    testDb = new LabTraceDatabase(dbName);
    adapter = new IndexedDbAdapter(testDb);
    localStorage.clear();
  });

  it('allocates numeric revision IDs beyond nine without overwriting history', async () => {
    const seed = await adapter.loadWorkspace();
    for (let i = 0; i < 12; i++) await adapter.saveWorkspace({...seed, runs: seed.runs.map(r => ({...r, notes: 'revision '+i}))});
    const rows = await testDb.runRevisions.where('runId').equals(seed.runs[0].id).toArray();
    expect(rows.length).toBe(13);
    expect(Math.max(...rows.map(r=>r.revisionNumber))).toBe(13);
    expect(new Set(rows.map(r=>r.id)).size).toBe(13);
  });

  it('1. Evidence and findings use run-scoped keys: two runs with identical local IDs coexist without collision', async () => {
    const seed = createSeedWorkspace();
    const run1: ExperimentRun = {
      ...seed.runs[0],
      id: 'LT-001',
      evidence: [
        { id: 'E-001', name: 'Oscilloscope 1', type: 'text/plain', text: 'Trace 1', step: 'S4', created: new Date().toISOString() },
      ],
      findings: [
        { id: 'resistor', step: 'S1', title: 'Finding R1', detail: 'Detail 1', status: 'Open', reviewNote: 'Note 1', source: 'Rule-based check', evidenceIds: ['E-001'] },
      ],
    };

    const run2: ExperimentRun = {
      ...seed.runs[0],
      id: 'LT-002',
      evidence: [
        { id: 'E-001', name: 'Oscilloscope 2', type: 'text/plain', text: 'Trace 2', step: 'S4', created: new Date().toISOString() },
      ],
      findings: [
        { id: 'resistor', step: 'S1', title: 'Finding R2', detail: 'Detail 2', status: 'Confirmed', reviewNote: 'Note 2', source: 'Rule-based check', evidenceIds: ['E-001'] },
      ],
    };

    await adapter.saveWorkspace({
      ...seed,
      runs: [run1, run2],
    });

    // Check raw IndexedDB records
    const allEvidence = await testDb.evidence.toArray();
    const allFindings = await testDb.findings.toArray();

    expect(allEvidence.length).toBe(2);
    expect(allFindings.length).toBe(2);
    expect(allEvidence.map((e) => e.id)).toContain('LT-001:E-001');
    expect(allEvidence.map((e) => e.id)).toContain('LT-002:E-001');
    expect(allFindings.map((f) => f.id)).toContain('LT-001:resistor');
    expect(allFindings.map((f) => f.id)).toContain('LT-002:resistor');

    // Reload workspace and verify runs maintain their respective evidence and finding notes
    const loaded = await adapter.loadWorkspace();
    const loadedR1 = loaded.runs.find((r) => r.id === 'LT-001');
    const loadedR2 = loaded.runs.find((r) => r.id === 'LT-002');

    expect(loadedR1?.evidence[0].text).toBe('Trace 1');
    expect(loadedR2?.evidence[0].text).toBe('Trace 2');
    expect(loadedR1?.findings[0].reviewNote).toBe('Note 1');
    expect(loadedR2?.findings[0].reviewNote).toBe('Note 2');

    // Now delete evidence from LT-001 only, and ensure LT-002 remains completely unaffected
    const updatedRuns = [
      { ...loadedR1!, evidence: [] },
      loadedR2!,
    ];
    await adapter.saveWorkspace({ ...loaded, runs: updatedRuns });

    const loadedAfterDelete = await adapter.loadWorkspace();
    expect(loadedAfterDelete.runs.find((r) => r.id === 'LT-001')?.evidence.length).toBe(0);
    expect(loadedAfterDelete.runs.find((r) => r.id === 'LT-002')?.evidence.length).toBe(1);
    expect(loadedAfterDelete.runs.find((r) => r.id === 'LT-002')?.evidence[0].text).toBe('Trace 2');
  });

  it('2. Review notes are faithfully reconstructed and preserved through save and reload', async () => {
    const seed = createSeedWorkspace();
    const run = {
      ...seed.runs[0],
      findings: [
        {
          id: 'resistor',
          step: 'S1',
          title: 'Resistor Check',
          detail: 'Nominal out of range',
          status: 'Confirmed' as const,
          reviewNote: 'Reviewed by lead researcher: nominal verified with calibrated multimeter.',
          source: 'Rule-based check' as const,
          evidenceIds: [],
        },
      ],
    };

    await adapter.saveWorkspace({ ...seed, runs: [run] });
    const loaded = await adapter.loadWorkspace();
    const loadedFinding = loaded.runs[0].findings[0];

    expect(loadedFinding.reviewNote).toBe('Reviewed by lead researcher: nominal verified with calibrated multimeter.');
    expect(loadedFinding.status).toBe('Confirmed');
  });

  it('3. Corrupted legacy localStorage migration fails closed, preserves backup, and never overwrites with seed', async () => {
    const corruptJson = '{"protocols": [BAD_JSON_SYNTAX}';
    localStorage.setItem('labtrace.workspace.v1', corruptJson);

    const migrationService = new MigrationService(testDb);

    await expect(migrationService.ensureMigrated()).rejects.toThrow('Legacy workspace migration failed');

    // Verify raw corrupted data is backed up under corrupt_backup key
    expect(localStorage.getItem('labtrace.workspace.v1.corrupt_backup')).toBe(corruptJson);

    // Verify database was NOT seeded or populated
    const runsCount = await testDb.runs.count();
    expect(runsCount).toBe(0);
  });

  it('4. Schema-invalid legacy localStorage migration fails closed and preserves backup', async () => {
    const invalidSchemaJson = JSON.stringify({
      protocols: [{ id: 12345 }], // invalid id type
      runs: 'not-an-array',
    });
    localStorage.setItem('labtrace.workspace.v1', invalidSchemaJson);

    const migrationService = new MigrationService(testDb);

    await expect(migrationService.ensureMigrated()).rejects.toThrow('Schema validation error');
    expect(localStorage.getItem('labtrace.workspace.v1.corrupt_backup')).toBe(invalidSchemaJson);

    const runsCount = await testDb.runs.count();
    expect(runsCount).toBe(0);
  });

  it('5. dataUrlToBlob surfaces an error immediately for invalid image data URLs', async () => {
    await expect(dataUrlToBlob('invalid-data-url')).rejects.toThrow('must begin with data: scheme');
    await expect(dataUrlToBlob('data:text/plain;not-base64')).rejects.toThrow('missing data comma separator');
  });

  it('6. computeContentHash fails closed if crypto.subtle is unavailable', async () => {
    const originalSubtle = globalThis.crypto?.subtle;
    try {
      Object.defineProperty(globalThis.crypto, 'subtle', {
        value: undefined,
        configurable: true,
      });

      await expect(computeContentHash('test content')).rejects.toThrow(
        'Web Crypto API unavailable: Cannot compute cryptographic content hash.'
      );
    } finally {
      Object.defineProperty(globalThis.crypto, 'subtle', {
        value: originalSubtle,
        configurable: true,
      });
    }
  });

  it('7. Immutable protocol versions are preserved for historical runs when protocol is updated', async () => {
    const initialWorkspace = await adapter.loadWorkspace();

    // Protocol P-001 starts at version 1.0
    const protoV1 = initialWorkspace.protocols.find((p) => p.id === 'P-001')!;
    expect(protoV1.version).toBe('1.0');

    // Run LT-001 is on version 1.0
    const runLT001 = initialWorkspace.runs.find((r) => r.id === 'LT-001')!;
    expect(runLT001.protocolVersion).toBe('1.0');
    expect(runLT001.protocolSnapshot?.version).toBe('1.0');

    // Update protocol P-001 to version 1.1 with new nominal resistor (330 ohm)
    const protoV11 = {
      ...protoV1,
      version: '1.1',
      nominal: 330,
    };

    // Create a new run LT-003 on version 1.1
    const runLT003: ExperimentRun = {
      ...runLT001,
      id: 'LT-003',
      protocolVersion: '1.1',
      resistor: '330',
      title: 'Run on v1.1',
    };

    await adapter.saveWorkspace({
      ...initialWorkspace,
      protocols: [protoV11],
      runs: [runLT001, runLT003],
    });

    // Check version records in IndexedDB
    const allVersions = await testDb.protocolVersions.toArray();
    const p001Versions = allVersions.filter((v) => v.protocolId === 'P-001');
    expect(p001Versions.length).toBe(2);
    expect(allVersions.some((v) => v.version === '1.0' && v.nominal === 220)).toBe(true);
    expect(allVersions.some((v) => v.version === '1.1' && v.nominal === 330)).toBe(true);

    // Reload workspace and verify historical run LT-001 faithfully retains v1.0 snapshot!
    const reloaded = await adapter.loadWorkspace();
    const reloadedLT001 = reloaded.runs.find((r) => r.id === 'LT-001');
    const reloadedLT003 = reloaded.runs.find((r) => r.id === 'LT-003');

    expect(reloadedLT001?.protocolVersion).toBe('1.0');
    expect(reloadedLT001?.protocolSnapshot?.version).toBe('1.0');
    expect(reloadedLT001?.protocolSnapshot?.nominal).toBe(220); // NOT changed to 330!

    expect(reloadedLT003?.protocolVersion).toBe('1.1');
    expect(reloadedLT003?.protocolSnapshot?.version).toBe('1.1');
    expect(reloadedLT003?.protocolSnapshot?.nominal).toBe(330);
  });

  it('8. Revision increments are allocated atomically in saveWorkspace with evidence hashes', async () => {
    const initialWorkspace = await adapter.loadWorkspace();
    const run = initialWorkspace.runs.find((r) => r.id === 'LT-001')!;

    // Perform two consecutive saves of LT-001 with modified notes
    await adapter.saveWorkspace({
      ...initialWorkspace,
      runs: [{ ...run, notes: 'First updated note' }],
    });

    await adapter.saveWorkspace({
      ...initialWorkspace,
      runs: [{ ...run, notes: 'Second updated note' }],
    });

    const revs = await testDb.runRevisions.where('runId').equals('LT-001').toArray();
    expect(revs.length).toBeGreaterThanOrEqual(2);

    const latestRev = revs[revs.length - 1];
    expect(latestRev.evidenceHashes).toBeDefined();
    expect(Array.isArray(latestRev.evidenceHashes)).toBe(true);

    // Attempting to overwrite an immutable protocol version with differing content fails
    const proto = initialWorkspace.protocols.find((p) => p.id === 'P-001')!;
    const tamperedProto = {
      ...proto,
      nominal: 9999, // tampered nominal without bumping version
    };

    await expect(
      adapter.saveWorkspace({
        ...initialWorkspace,
        protocols: [tamperedProto],
      })
    ).rejects.toThrow('Cannot overwrite immutable protocol version record');
  });

  it('9. Correctly allocates revision numbers beyond 9 revisions without lexicographic collision', async () => {
    const initialWorkspace = await adapter.loadWorkspace();

    // Perform 11 sequential saves to push revisions through 2 to 12
    let currentWorkspace = initialWorkspace;
    for (let i = 1; i <= 11; i++) {
      currentWorkspace = {
        ...currentWorkspace,
        runs: currentWorkspace.runs.map((r) =>
          r.id === 'LT-001' ? { ...r, notes: `Revision iteration ${i}` } : r
        ),
      };
      await adapter.saveWorkspace(currentWorkspace);
    }

    const revs = await testDb.runRevisions.where('runId').equals('LT-001').toArray();
    // Verify that revisions 10, 11, 12 exist and have distinct sequential revision numbers
    const revNumbers = revs.map((r) => r.revisionNumber).sort((a, b) => a - b);
    expect(revNumbers).toContain(10);
    expect(revNumbers).toContain(11);
    expect(revNumbers).toContain(12);

    // Verify all revision IDs are unique and no ID was overwritten
    const revIds = new Set(revs.map((r) => r.id));
    expect(revIds.size).toBe(revs.length);
    expect(revIds.has('REV-LT-001-10')).toBe(true);
    expect(revIds.has('REV-LT-001-11')).toBe(true);
    expect(revIds.has('REV-LT-001-12')).toBe(true);
  });

  it('10. Full workspace export and importJson faithfully restores historical revisions and versions', async () => {
    // Generate a full backup JSON string
    const backupJson = await adapter.exportJson();
    expect(backupJson).toContain('historicalRevisions');
    expect(backupJson).toContain('historicalVersions');

    // Wipe the database
    await testDb.runRevisions.clear();
    await testDb.protocolVersions.clear();
    expect((await testDb.runRevisions.toArray()).length).toBe(0);

    // Import the backup bundle
    const restored = await adapter.importJson(backupJson);
    expect(restored.runs.length).toBeGreaterThan(0);

    // Verify historical tables are completely restored
    const restoredRevs = await testDb.runRevisions.toArray();
    const restoredVersions = await testDb.protocolVersions.toArray();
    expect(restoredRevs.length).toBeGreaterThan(0);
    expect(restoredVersions.length).toBeGreaterThan(0);
  });
});


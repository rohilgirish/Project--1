import { describe, it, expect, beforeEach } from 'vitest';
import { LabTraceDatabase } from '../services/persistence/database';
import { IndexedDbAdapter } from '../services/persistence/indexedDbAdapter';
import { MigrationService } from '../services/persistence/migrationService';
import { TransactionService } from '../services/persistence/transactionService';
import { computeContentHash } from '../services/persistence/blobUtils';
import { createSeedWorkspace } from '../domain/models/seed';

describe('Phase 3: Database & IndexedDB Persistence Suite', () => {
  let testDb: LabTraceDatabase;
  let adapter: IndexedDbAdapter;

  beforeEach(async () => {
    // Generate unique database name per test for complete test isolation
    const dbName = `TestDb_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    testDb = new LabTraceDatabase(dbName);
    adapter = new IndexedDbAdapter(testDb);
    localStorage.clear();
  });

  it('1. Initializes versioned Dexie schema with all 11 indexed tables', async () => {
    await testDb.open();
    const tableNames = testDb.tables.map((t) => t.name);

    expect(tableNames).toContain('protocols');
    expect(tableNames).toContain('protocolVersions');
    expect(tableNames).toContain('runs');
    expect(tableNames).toContain('runRevisions');
    expect(tableNames).toContain('measurements');
    expect(tableNames).toContain('evidence');
    expect(tableNames).toContain('findings');
    expect(tableNames).toContain('reviewEvents');
    expect(tableNames).toContain('inferenceEvents');
    expect(tableNames).toContain('reports');
    expect(tableNames).toContain('settings');
    expect(tableNames.length).toBe(11);
  });

  it('2. Stores evidence items as binary Blob objects with SHA-256 content hashes', async () => {
    const rawImageBytes = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13]);
    const imageBlob = new Blob([rawImageBytes], { type: 'image/png' });
    const contentHash = await computeContentHash(imageBlob);

    await testDb.evidence.put({
      id: 'LT-001:E-TEST-001',
      evidenceId: 'E-TEST-001',
      runId: 'LT-001',
      stepId: 'S4',
      filename: 'oscilloscope_capture.png',
      mimeType: 'image/png',
      contentHash,
      blob: imageBlob,
      createdAt: new Date().toISOString(),
    });

    const retrieved = await testDb.evidence.get('LT-001:E-TEST-001');
    expect(retrieved).toBeDefined();
    expect(retrieved?.filename).toBe('oscilloscope_capture.png');
    expect(retrieved?.mimeType).toBe('image/png');
    expect(retrieved?.blob).toBeInstanceOf(Blob);
    expect(retrieved?.blob.size).toBe(rawImageBytes.length);
    expect(retrieved?.contentHash).toBe(contentHash);
  });

  it('3. Atomically records immutable revision snapshots with incrementing revision numbers', async () => {
    const txService = new TransactionService(testDb);
    const seed = createSeedWorkspace();
    const run = seed.runs[0];

    // Seed run into db first
    await testDb.runs.put({
      id: run.id,
      protocolVersionId: `PV-${run.protocolId}-v1.0`,
      protocolId: run.protocolId,
      title: run.title,
      status: run.status,
      resistor: run.resistor,
      settings: run.settings,
      notes: run.notes,
      revisionNumber: 0,
      createdAt: run.created,
      updatedAt: run.updated,
    });

    const rev1 = await txService.commitRunRevision(run);
    expect(rev1).toBe(1);

    const revsAfter1 = await txService.getRunRevisions(run.id);
    expect(revsAfter1.length).toBe(1);
    expect(revsAfter1[0].revisionNumber).toBe(1);
    expect(revsAfter1[0].contentHash.length).toBe(64);

    // Modify run and commit revision 2
    const modifiedRun = {
      ...run,
      notes: 'Added observation note on thermal stability',
    };
    const rev2 = await txService.commitRunRevision(modifiedRun);
    expect(rev2).toBe(2);

    const revsAfter2 = await txService.getRunRevisions(run.id);
    expect(revsAfter2.length).toBe(2);
    expect(revsAfter2[1].revisionNumber).toBe(2);
    expect(revsAfter2[1].contentHash).not.toBe(revsAfter1[0].contentHash);

    // Verify run record's revisionNumber updated
    const updatedRun = await testDb.runs.get(run.id);
    expect(updatedRun?.revisionNumber).toBe(2);
  });

  it('4. Idempotently migrates legacy localStorage data into Dexie IndexedDB', async () => {
    const seed = createSeedWorkspace();
    localStorage.setItem('labtrace.workspace.v1', JSON.stringify(seed));

    const migrationService = new MigrationService(testDb);
    await migrationService.ensureMigrated();

    // Verify protocols and versions exist in Dexie
    const protocols = await testDb.protocols.toArray();
    const versions = await testDb.protocolVersions.toArray();
    const runs = await testDb.runs.toArray();
    const settings = await testDb.settings.get('app_settings');

    expect(protocols.length).toBe(seed.protocols.length);
    expect(versions.length).toBe(seed.protocols.length);
    expect(runs.length).toBe(seed.runs.length);
    expect(settings?.schemaVersion).toBeGreaterThanOrEqual(1);

    // Idempotent: running again causes no duplication
    await migrationService.ensureMigrated();
    const protocolsAgain = await testDb.protocols.toArray();
    expect(protocolsAgain.length).toBe(seed.protocols.length);
  });

  it('5. Exports workspace to JSON and restores with roundtrip fidelity', async () => {
    const initialWorkspace = await adapter.loadWorkspace();
    expect(initialWorkspace.protocols.length).toBeGreaterThan(0);
    expect(initialWorkspace.runs.length).toBeGreaterThan(0);

    const exportedJson = await adapter.exportJson();
    expect(typeof exportedJson).toBe('string');

    // Create a new fresh database and import into it
    const dbName2 = `TestDb_Import_${Date.now()}`;
    const db2 = new LabTraceDatabase(dbName2);
    const adapter2 = new IndexedDbAdapter(db2);

    const importedWorkspace = await adapter2.importJson(exportedJson);
    expect(importedWorkspace.protocols.length).toBe(initialWorkspace.protocols.length);
    expect(importedWorkspace.runs.length).toBe(initialWorkspace.runs.length);
    expect(importedWorkspace.protocols[0].id).toBe(initialWorkspace.protocols[0].id);
    expect(importedWorkspace.runs[0].id).toBe(initialWorkspace.runs[0].id);
  });

  it('6. Resets workspace to pristine seed state', async () => {
    await adapter.loadWorkspace();

    // Add extra dummy run
    await testDb.runs.put({
      id: 'LT-EXTRA',
      protocolVersionId: 'PV-P-001-v1.0',
      protocolId: 'P-001',
      title: 'Extra Run',
      status: 'Draft',
      resistor: '220',
      settings: '',
      notes: '',
      revisionNumber: 1,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const beforeReset = await testDb.runs.toArray();
    expect(beforeReset.some((r) => r.id === 'LT-EXTRA')).toBe(true);

    const resetState = await adapter.resetWorkspace();
    const afterReset = await testDb.runs.toArray();

    expect(afterReset.some((r) => r.id === 'LT-EXTRA')).toBe(false);
    expect(resetState.runs.length).toBe(2);
    expect(resetState.runs[0].id).toBe('LT-001');
    expect(resetState.runs[1].id).toBe('LT-002');
  });
});

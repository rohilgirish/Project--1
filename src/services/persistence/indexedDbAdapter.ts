import { WorkspacePersistenceAdapter } from './persistenceAdapter';
import {
  WorkspaceState,
  Protocol,
  ExperimentRun,
  MeasurementPair,
  EvidenceItem,
  Finding,
  ReviewEvent,
  AuditLog,
} from '../../domain/models/types';
import { LabTraceDatabase, db } from './database';
import { MigrationService } from './migrationService';
import { TransactionService } from './transactionService';
import { blobToDataUrl, dataUrlToBlob, computeContentHash } from './blobUtils';
import { WorkspaceStateSchema } from '../../domain/schemas/entitySchemas';
import { createSeedWorkspace } from '../../domain/models/seed';

export class IndexedDbAdapter implements WorkspacePersistenceAdapter {
  private db: LabTraceDatabase;
  private migrationService: MigrationService;
  private transactionService: TransactionService;

  constructor(customDb?: LabTraceDatabase) {
    this.db = customDb || db;
    this.migrationService = new MigrationService(this.db);
    this.transactionService = new TransactionService(this.db);
  }

  public getDatabase(): LabTraceDatabase {
    return this.db;
  }

  public getTransactionService(): TransactionService {
    return this.transactionService;
  }

  /**
   * Loads full workspace state from IndexedDB, ensuring migration was executed.
   */
  public async loadWorkspace(): Promise<WorkspaceState> {
    await this.migrationService.ensureMigrated();

    const [
      protocolRecords,
      versionRecords,
      runRecords,
      measurementRecords,
      evidenceRecords,
      findingRecords,
      reviewRecords,
      inferenceRecords,
      settingsRecord,
    ] = await Promise.all([
      this.db.protocols.toArray(),
      this.db.protocolVersions.toArray(),
      this.db.runs.toArray(),
      this.db.measurements.toArray(),
      this.db.evidence.toArray(),
      this.db.findings.toArray(),
      this.db.reviewEvents.toArray(),
      this.db.inferenceEvents.toArray(),
      this.db.settings.get('app_settings'),
    ]);

    // Reconstruct protocols with active versions
    const protocols: Protocol[] = protocolRecords.map((p) => {
      const activeVer =
        versionRecords.find((v) => v.id === p.activeVersionId) ||
        versionRecords.find((v) => v.protocolId === p.id);

      return {
        id: p.id,
        title: p.title,
        discipline: p.discipline,
        version: activeVer?.version || '1.0',
        description: activeVer?.description || '',
        steps: activeVer?.steps || [],
        requiredTrials: activeVer?.requiredTrials || 3,
        nominal: activeVer?.nominal || 220,
        tolerancePercent: activeVer?.tolerancePercent,
      };
    });

    // Reconstruct runs
    const runs: ExperimentRun[] = await Promise.all(
      runRecords.map(async (r) => {
        const runMeasurements: MeasurementPair[] = measurementRecords
          .filter((m) => m.runId === r.id)
          .sort((a, b) => a.trialNumber - b.trialNumber)
          .map((m) => ({
            id: m.id,
            v: m.v,
            i: m.i,
          }));

        const runEvidence: EvidenceItem[] = await Promise.all(
          evidenceRecords
            .filter((e) => e.runId === r.id)
            .map(async (e) => {
              let dataUrl: string | undefined = undefined;
              if (e.blob && e.mimeType?.startsWith('image/')) {
                try {
                  dataUrl = await blobToDataUrl(e.blob);
                } catch {
                  dataUrl = undefined;
                }
              }
              return {
                id: e.id,
                name: e.filename,
                type: e.mimeType,
                text: e.textContent,
                dataUrl,
                step: e.stepId,
                created: e.createdAt,
              };
            })
        );

        const runFindings: Finding[] = findingRecords
          .filter((f) => f.runId === r.id)
          .map((f) => ({
            id: f.requirementId || f.id,
            step: f.stepId,
            title: f.title,
            detail: f.detail,
            status: f.status,
            source: f.source,
            evidenceIds: f.evidenceIds,
          }));

        const runReviews: ReviewEvent[] = reviewRecords
          .filter((rev) => rev.runId === r.id)
          .map((rev) => ({
            id: rev.id,
            findingId: rev.findingId,
            date: rev.createdAt,
            oldStatus: rev.previousStatus,
            newStatus: rev.newStatus,
            reviewerNote: rev.reviewerNote,
          }));

        const proto = protocols.find((p) => p.id === r.protocolId);

        return {
          id: r.id,
          protocolId: r.protocolId,
          protocolVersion: r.protocolVersionId.replace(`PV-${r.protocolId}-v`, '') || '1.0',
          protocolSnapshot: proto,
          title: r.title,
          created: r.createdAt,
          updated: r.updatedAt,
          status: r.status,
          resistor: r.resistor,
          settings: r.settings,
          notes: r.notes,
          measurements: runMeasurements,
          evidence: runEvidence,
          findings: runFindings,
          reviews: runReviews,
          checks: [],
        };
      })
    );

    // Reconstruct logs
    const logs: AuditLog[] = inferenceRecords.map((inf) => ({
      id: inf.id,
      date: inf.createdAt,
      run: inf.runId,
      mode: inf.requestedMode,
      result: inf.success ? 'PASS / OK' : `FAIL: ${inf.errorMessage || 'Error'}`,
    }));

    return {
      protocols,
      runs,
      logs,
      cloudPrivacyConsent: Boolean(settingsRecord?.cloudPrivacyConsent),
    };
  }

  /**
   * Saves workspace state to Dexie with atomic revision tracking.
   * Pre-processes blobs and hashes before entering Dexie transaction to prevent premature commit.
   */
  public async saveWorkspace(state: WorkspaceState): Promise<void> {
    const now = new Date().toISOString();

    // 1. Precompute protocols
    const preparedProtocols: Array<{
      protocol: any;
      version: any;
    }> = [];

    for (const p of state.protocols) {
      const versionId = `PV-${p.id}-v${p.version || '1.0'}`;
      const sourceHash = await computeContentHash(
        JSON.stringify({
          steps: p.steps,
          nominal: p.nominal,
          tolerance: p.tolerancePercent,
          trials: p.requiredTrials,
        })
      );

      preparedProtocols.push({
        protocol: {
          id: p.id,
          title: p.title,
          discipline: p.discipline,
          activeVersionId: versionId,
          createdAt: now,
          updatedAt: now,
        },
        version: {
          id: versionId,
          protocolId: p.id,
          version: p.version || '1.0',
          description: p.description,
          steps: p.steps,
          requiredTrials: p.requiredTrials,
          nominal: p.nominal,
          tolerancePercent: p.tolerancePercent,
          sourceHash,
          approvedAt: now,
          createdAt: now,
        },
      });
    }

    // 2. Precompute runs, measurements, evidence, findings, reviews
    const existingRuns = await this.db.runs.toArray();
    const existingRunMap = new Map(existingRuns.map((r) => [r.id, r]));

    const preparedRuns: Array<{
      run: any;
      revision: any;
      measurements: any[];
      evidence: any[];
      findings: any[];
      reviews: any[];
    }> = [];

    for (const r of state.runs) {
      const versionId = `PV-${r.protocolId}-v${r.protocolVersion || '1.0'}`;
      const existing = existingRunMap.get(r.id);
      const currentRev = existing ? existing.revisionNumber : 0;
      const nextRev = currentRev + 1;

      const snapshot = {
        id: r.id,
        title: r.title,
        protocolId: r.protocolId,
        protocolVersion: r.protocolVersion,
        status: r.status,
        resistor: r.resistor,
        settings: r.settings,
        notes: r.notes,
        measurements: r.measurements,
        findings: r.findings,
        reviews: r.reviews,
        checks: r.checks,
      };
      const contentHash = await computeContentHash(JSON.stringify(snapshot));

      // Measurements
      const measurements: any[] = [];
      let trialNum = 1;
      for (const m of r.measurements) {
        measurements.push({
          id: m.id || `m-${r.id}-${trialNum}`,
          runId: r.id,
          stepId: 'S3',
          trialNumber: trialNum++,
          v: m.v,
          i: m.i,
          recordedAt: now,
        });
      }

      // Evidence
      const evidenceList: any[] = [];
      for (const ev of r.evidence) {
        let blob: Blob;
        if (ev.dataUrl) {
          try {
            blob = await dataUrlToBlob(ev.dataUrl);
          } catch {
            blob = new Blob([ev.text || ''], { type: ev.type || 'text/plain' });
          }
        } else {
          blob = new Blob([ev.text || ''], { type: ev.type || 'text/plain' });
        }

        const evHash = await computeContentHash(blob);
        evidenceList.push({
          id: ev.id,
          runId: r.id,
          stepId: ev.step || 'S4',
          filename: ev.name,
          mimeType: ev.type,
          contentHash: evHash,
          blob,
          textContent: ev.text,
          createdAt: ev.created || now,
        });
      }

      // Findings
      const findingsList: any[] = [];
      for (const f of r.findings) {
        findingsList.push({
          id: f.id,
          runId: r.id,
          requirementId: f.id,
          stepId: f.step,
          severity: f.id === 'resistor' ? 'error' : 'warn',
          title: f.title,
          detail: f.detail,
          status: f.status,
          source: f.source,
          evidenceIds: f.evidenceIds || [],
          createdAt: now,
        });
      }

      // Reviews
      const reviewsList: any[] = [];
      for (const rev of r.reviews) {
        reviewsList.push({
          id: rev.id,
          findingId: rev.findingId,
          runId: r.id,
          previousStatus: rev.oldStatus,
          newStatus: rev.newStatus,
          reviewerNote: rev.reviewerNote,
          createdAt: rev.date || now,
        });
      }

      preparedRuns.push({
        run: {
          id: r.id,
          protocolVersionId: versionId,
          protocolId: r.protocolId,
          title: r.title,
          status: r.status,
          resistor: r.resistor || '',
          settings: r.settings || '',
          notes: r.notes || '',
          revisionNumber: nextRev,
          createdAt: r.created || now,
          updatedAt: now,
        },
        revision: {
          id: `REV-${r.id}-${nextRev}`,
          runId: r.id,
          revisionNumber: nextRev,
          createdAt: now,
          contentHash,
          snapshot,
        },
        measurements,
        evidence: evidenceList,
        findings: findingsList,
        reviews: reviewsList,
      });
    }

    // 3. Perform atomic Dexie writes
    await this.db.transaction(
      'rw',
      [
        this.db.protocols,
        this.db.protocolVersions,
        this.db.runs,
        this.db.runRevisions,
        this.db.measurements,
        this.db.evidence,
        this.db.findings,
        this.db.reviewEvents,
        this.db.settings,
      ],
      async () => {
        // Protocols
        for (const p of preparedProtocols) {
          await this.db.protocols.put(p.protocol);
          await this.db.protocolVersions.put(p.version);
        }

        // Runs and related tables
        for (const r of preparedRuns) {
          await this.db.runs.put(r.run);
          await this.db.runRevisions.put(r.revision);

          // Delete existing measurements, evidence, findings for this run
          await this.db.measurements.where('runId').equals(r.run.id).delete();
          for (const m of r.measurements) {
            await this.db.measurements.put(m);
          }

          await this.db.evidence.where('runId').equals(r.run.id).delete();
          for (const ev of r.evidence) {
            await this.db.evidence.put(ev);
          }

          await this.db.findings.where('runId').equals(r.run.id).delete();
          for (const f of r.findings) {
            await this.db.findings.put(f);
          }

          for (const rev of r.reviews) {
            await this.db.reviewEvents.put(rev);
          }
        }

        // Settings
        await this.db.settings.put({
          id: 'app_settings',
          schemaVersion: 1,
          cloudPrivacyConsent: Boolean(state.cloudPrivacyConsent),
          updatedAt: now,
        });
      }
    );
  }

  /**
   * Exports full workspace JSON with Blobs serialized as data URLs for portability.
   */
  public async exportJson(): Promise<string> {
    const state = await this.loadWorkspace();
    return JSON.stringify(state, null, 2);
  }

  /**
   * Validates and imports a JSON backup, restoring all tables.
   */
  public async importJson(jsonStr: string): Promise<WorkspaceState> {
    const parsed = JSON.parse(jsonStr);
    const validated = WorkspaceStateSchema.parse(parsed);
    await this.migrationService.importWorkspaceToDb(validated, false);
    return await this.loadWorkspace();
  }

  /**
   * Resets workspace to pristine initial seed state.
   */
  public async resetWorkspace(): Promise<WorkspaceState> {
    await this.db.transaction(
      'rw',
      [
        this.db.protocols,
        this.db.protocolVersions,
        this.db.runs,
        this.db.runRevisions,
        this.db.measurements,
        this.db.evidence,
        this.db.findings,
        this.db.reviewEvents,
        this.db.inferenceEvents,
        this.db.reports,
        this.db.settings,
      ],
      async () => {
        await Promise.all([
          this.db.protocols.clear(),
          this.db.protocolVersions.clear(),
          this.db.runs.clear(),
          this.db.runRevisions.clear(),
          this.db.measurements.clear(),
          this.db.evidence.clear(),
          this.db.findings.clear(),
          this.db.reviewEvents.clear(),
          this.db.inferenceEvents.clear(),
          this.db.reports.clear(),
          this.db.settings.clear(),
        ]);
      }
    );

    const seed = createSeedWorkspace();
    await this.migrationService.importWorkspaceToDb(seed, true);
    return await this.loadWorkspace();
  }
}

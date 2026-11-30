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

export interface FullWorkspaceExportBundle {
  workspace: WorkspaceState;
  historicalVersions?: any[];
  historicalRevisions?: any[];
  reports?: any[];
  inferenceEvents?: any[];
}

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
   * Reconstitutes exact historical protocol versions for each run without synthesizing defaults.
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

    // Map protocols with their currently active version
    const protocols: Protocol[] = protocolRecords.map((p) => {
      const activeVer =
        versionRecords.find((v) => v.id === p.activeVersionId) ||
        versionRecords.find((v) => v.protocolId === p.id);

      if (!activeVer) {
        throw new Error(`Integrity error: Protocol ${p.id} has no valid active version record.`);
      }

      return {
        id: p.id,
        title: p.title,
        discipline: p.discipline,
        version: activeVer.version,
        description: activeVer.description,
        steps: activeVer.steps,
        requiredTrials: activeVer.requiredTrials,
        nominal: activeVer.nominal,
        tolerancePercent: activeVer.tolerancePercent,
        templateId: p.templateId || activeVer.templateId,
        formula: p.formula || activeVer.formula,
        target: p.target ?? activeVer.target,
        tolerance: p.tolerance ?? activeVer.tolerance,
        toleranceKind: p.toleranceKind || activeVer.toleranceKind,
        unit: p.unit || activeVer.unit,
        fields: p.fields || activeVer.fields,
        assumptions: p.assumptions || activeVer.assumptions,
      };
    });

    // Reconstruct runs with exact historical protocol snapshots
    const runs: ExperimentRun[] = await Promise.all(
      runRecords.map(async (r) => {
        // Look up the exact historical protocol version referenced by the run
        const matchedVersion = versionRecords.find((v) => v.id === r.protocolVersionId);
        if (!matchedVersion) {
          throw new Error(
            `Integrity error: Run ${r.id} references missing protocol version ${r.protocolVersionId}. Cannot synthesize defaults.`
          );
        }

        const matchedProtocolRecord = protocolRecords.find((p) => p.id === matchedVersion.protocolId);
        const historicalProtocolSnapshot: Protocol = {
          id: matchedVersion.protocolId,
          title: matchedProtocolRecord?.title || matchedVersion.protocolId,
          discipline: matchedProtocolRecord?.discipline || 'Physics',
          version: matchedVersion.version,
          description: matchedVersion.description,
          steps: matchedVersion.steps,
          requiredTrials: matchedVersion.requiredTrials,
          nominal: matchedVersion.nominal,
          tolerancePercent: matchedVersion.tolerancePercent,
          templateId: matchedVersion.templateId || matchedProtocolRecord?.templateId,
          formula: matchedVersion.formula || matchedProtocolRecord?.formula,
          target: matchedVersion.target ?? matchedProtocolRecord?.target,
          tolerance: matchedVersion.tolerance ?? matchedProtocolRecord?.tolerance,
          toleranceKind: matchedVersion.toleranceKind || matchedProtocolRecord?.toleranceKind,
          unit: matchedVersion.unit || matchedProtocolRecord?.unit,
          fields: matchedVersion.fields || matchedProtocolRecord?.fields,
          assumptions: matchedVersion.assumptions || matchedProtocolRecord?.assumptions,
        };

        const runMeasurements: MeasurementPair[] = measurementRecords
          .filter((m) => m.runId === r.id)
          .sort((a, b) => a.trialNumber - b.trialNumber)
          .map((m) => ({
            id: m.measurementId || (m.id.includes(':') ? m.id.split(':')[1] : m.id),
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
              const localEvidenceId = e.evidenceId || (e.id.includes(':') ? e.id.split(':')[1] : e.id);
              return {
                id: localEvidenceId,
                name: e.filename,
                type: e.mimeType,
                text: e.textContent,
                dataUrl,
                step: e.stepId,
                created: e.createdAt,
                runId: e.runId,
                templateId: e.templateId,
                observationIndex: e.observationIndex,
              };
            })
        );

        const runFindings: Finding[] = findingRecords
          .filter((f) => f.runId === r.id)
          .map((f) => {
            const localFindingId = f.findingId || (f.id.includes(':') ? f.id.split(':')[1] : f.requirementId || f.id);
            return {
              id: localFindingId,
              step: f.stepId,
              title: f.title,
              detail: f.detail,
              status: f.status,
              reviewNote: f.reviewNote || '', // Faithfully reconstructed
              source: f.source,
              evidenceIds: f.evidenceIds || [],
              runId: f.runId,
              severity: f.severity,
              fieldIndex: f.fieldIndex,
              trialIndex: f.trialIndex,
            };
          });

        const runReviews: ReviewEvent[] = reviewRecords
          .filter((rev) => rev.runId === r.id)
          .map((rev) => ({
            id: rev.id.startsWith(r.id + ':') ? rev.id.slice(r.id.length + 1) : rev.id,
            findingId: rev.findingId,
            date: rev.createdAt,
            oldStatus: rev.previousStatus,
            newStatus: rev.newStatus,
            reviewerNote: rev.reviewerNote,
          }));

        return {
          id: r.id,
          protocolId: r.protocolId,
          protocolVersion: matchedVersion.version,
          protocolSnapshot: historicalProtocolSnapshot,
          title: r.title,
          created: r.createdAt,
          updated: r.updatedAt,
          status: r.status,
          resistor: r.resistor,
          settings: r.settings,
          notes: r.notes,
          revisionNumber: r.revisionNumber || 1,
          measurements: runMeasurements,
          evidence: runEvidence,
          findings: runFindings,
          reviews: runReviews,
          checks: [],
          templateId: r.templateId,
          discipline: r.discipline,
          formula: r.formula,
          unit: r.unit,
          target: r.target,
          tolerance: r.tolerance,
          toleranceKind: r.toleranceKind,
          fields: r.fields,
          trials: r.trials,
          trialResults: r.trialResults,
          assumptions: r.assumptions,
          aiAnalysis: r.aiAnalysis,
        };
      })
    );

    // Reconstruct logs from inference records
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
   * Writes inference log records to inferenceEvents table.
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
          templateId: p.templateId,
          formula: p.formula,
          target: p.target,
          tolerance: p.tolerance,
          toleranceKind: p.toleranceKind,
          unit: p.unit,
          fields: p.fields,
          assumptions: p.assumptions,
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
          templateId: p.templateId,
          formula: p.formula,
          target: p.target,
          tolerance: p.tolerance,
          toleranceKind: p.toleranceKind,
          unit: p.unit,
          fields: p.fields,
          assumptions: p.assumptions,
        },
      });
    }

    // 2. Precompute runs, measurements, evidence, findings, reviews
    const preparedRuns: Array<{
      run: any;
      contentHash: string;
      snapshot: any;
      measurements: any[];
      evidence: any[];
      findings: any[];
      reviews: any[];
    }> = [];

    for (const r of state.runs) {
      const versionId = `PV-${r.protocolId}-v${r.protocolVersion || '1.0'}`;
      const snapshot = {
        id: r.id,
        title: r.title,
        protocolId: r.protocolId,
        protocolVersion: r.protocolVersion,
        protocolSnapshot: r.protocolSnapshot,
        status: r.status,
        resistor: r.resistor,
        settings: r.settings,
        notes: r.notes,
        measurements: r.measurements,
        findings: r.findings,
        reviews: r.reviews,
        checks: r.checks,
        templateId: r.templateId,
        discipline: r.discipline,
        formula: r.formula,
        unit: r.unit,
        target: r.target,
        tolerance: r.tolerance,
        toleranceKind: r.toleranceKind,
        fields: r.fields,
        trials: r.trials,
        trialResults: r.trialResults,
        assumptions: r.assumptions,
        aiAnalysis: r.aiAnalysis,
      };
      const contentHash = await computeContentHash(JSON.stringify(snapshot));

      // Measurements: Scoped ID ${r.id}:${m.id}
      const measurements: any[] = [];
      let trialNum = 1;
      for (const m of r.measurements) {
        const localId = m.id || `m${trialNum}`;
        measurements.push({
          id: `${r.id}:${localId}`,
          measurementId: localId,
          runId: r.id,
          stepId: 'S3',
          trialNumber: trialNum++,
          v: m.v,
          i: m.i,
          recordedAt: now,
        });
      }

      // Evidence: Scoped ID ${r.id}:${ev.id}
      const evidenceList: any[] = [];
      for (const ev of r.evidence) {
        let blob: Blob;
        if (ev.dataUrl) {
          blob = await dataUrlToBlob(ev.dataUrl);
        } else {
          blob = new Blob([ev.text || ''], { type: ev.type || 'text/plain' });
        }

        const evHash = await computeContentHash(blob);
        evidenceList.push({
          id: `${r.id}:${ev.id}`,
          evidenceId: ev.id,
          runId: r.id,
          stepId: ev.step || 'S4',
          filename: ev.name,
          mimeType: ev.type,
          contentHash: evHash,
          blob,
          textContent: ev.text,
          createdAt: ev.created || now,
          templateId: ev.templateId,
          observationIndex: ev.observationIndex,
        });
      }

      // Findings: Scoped ID ${r.id}:${f.id}
      const findingsList: any[] = [];
      for (const f of r.findings) {
        findingsList.push({
          id: `${r.id}:${f.id}`,
          findingId: f.id,
          runId: r.id,
          requirementId: f.id,
          stepId: f.step,
          severity: f.severity || (f.id === 'resistor' ? 'error' : 'warn'),
          title: f.title,
          detail: f.detail,
          status: f.status,
          reviewNote: f.reviewNote || '', // Faithfully preserved
          source: f.source,
          evidenceIds: f.evidenceIds || [],
          createdAt: now,
          templateId: f.templateId,
          trialIndex: f.trialIndex,
          fieldIndex: f.fieldIndex,
        });
      }

      // Reviews: Scoped ID ${r.id}:${rev.id}
      const reviewsList: any[] = [];
      for (const rev of r.reviews) {
        const scopedRevId = rev.id.startsWith(`${r.id}:`) ? rev.id : `${r.id}:${rev.id}`;
        reviewsList.push({
          id: scopedRevId,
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
          createdAt: r.created || now,
          updatedAt: now,
          templateId: r.templateId,
          discipline: r.discipline,
          formula: r.formula,
          unit: r.unit,
          target: r.target,
          tolerance: r.tolerance,
          toleranceKind: r.toleranceKind,
          fields: r.fields,
          trials: r.trials,
          trialResults: r.trialResults,
          assumptions: r.assumptions,
          aiAnalysis: r.aiAnalysis,
        },
        contentHash,
        snapshot,
        measurements,
        evidence: evidenceList,
        findings: findingsList,
        reviews: reviewsList,
      });
    }

    // 3. Precompute inference log records from workspace.logs
    const preparedLogs: any[] = [];
    if (Array.isArray(state.logs)) {
      for (const l of state.logs) {
        preparedLogs.push({
          id: l.id,
          runId: l.run,
          operation: 'verification',
          requestedMode: l.mode,
          actualSource: 'unknown',
          success: l.result.toLowerCase().includes('pass') || l.result.toLowerCase().includes('ok'),
          errorMessage: l.result,
          createdAt: l.date || now,
        });
      }
    }

    // 4. Perform atomic Dexie writes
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
        this.db.settings,
      ],
      async () => {
        // Protocols: Put protocol entity and immutably insert new version record
        for (const p of preparedProtocols) {
          await this.db.protocols.put(p.protocol);
          const existingVersion = await this.db.protocolVersions.get(p.version.id);
          if (!existingVersion) {
            await this.db.protocolVersions.add(p.version);
          } else if (existingVersion.sourceHash !== p.version.sourceHash) {
            throw new Error(`Cannot overwrite immutable protocol version record ${p.version.id}`);
          }
        }

        // Runs and atomic revision increments
        for (const r of preparedRuns) {
          // Strictly atomic revision number allocation inside transaction using numeric max (surpassing lexicographic limits beyond 9 revisions)
          const currentRunRecord = await this.db.runs.get(r.run.id);
          const existingRevisions = await this.db.runRevisions.where('runId').equals(r.run.id).toArray();
          const nextRev = existingRevisions.reduce((max, rev) => Math.max(max, rev.revisionNumber), currentRunRecord?.revisionNumber ?? 0) + 1;
          const revId = `REV-${r.run.id}-${nextRev}`;

          // Immutably add revision record with contentHash and evidenceHashes
          await this.db.runRevisions.add({
            id: revId,
            runId: r.run.id,
            revisionNumber: nextRev,
            createdAt: now,
            contentHash: r.contentHash,
            evidenceHashes: r.evidence.map((ev: any) => ({ id: ev.evidenceId, hash: ev.contentHash })),
            snapshot: r.snapshot,
          });

          await this.db.runs.put({
            ...r.run,
            revisionNumber: nextRev,
            updatedAt: now,
          });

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

        // Inference Events (Audit Logs)
        for (const l of preparedLogs) {
          await this.db.inferenceEvents.put(l);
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
   * Exports full workspace JSON bundle including historical versions, revisions, and logs.
   */
  public async exportJson(): Promise<string> {
    const workspace = await this.loadWorkspace();
    const [historicalVersions, historicalRevisions, reports, inferenceEvents] = await Promise.all([
      this.db.protocolVersions.toArray(),
      this.db.runRevisions.toArray(),
      this.db.reports.toArray(),
      this.db.inferenceEvents.toArray(),
    ]);

    const bundle: FullWorkspaceExportBundle = {
      workspace,
      historicalVersions,
      historicalRevisions,
      reports,
      inferenceEvents,
    };

    return JSON.stringify(bundle, null, 2);
  }

  /**
   * Validates and imports a JSON backup, restoring all tables, historical versions, revisions, and reports.
   */
  public async importJson(jsonStr: string): Promise<WorkspaceState> {
    const parsed = JSON.parse(jsonStr);

    let workspace: WorkspaceState;
    let bundle: FullWorkspaceExportBundle | null = null;
    if (parsed && typeof parsed === 'object' && 'workspace' in parsed) {
      bundle = parsed as FullWorkspaceExportBundle;
      workspace = WorkspaceStateSchema.parse(bundle.workspace);
    } else {
      workspace = WorkspaceStateSchema.parse(parsed);
    }

    await this.migrationService.importWorkspaceToDb(workspace, false);

    // If restoring a full export bundle, restore historical revisions, versions, reports, and inference events
    if (bundle) {
      await this.db.transaction(
        'rw',
        [this.db.protocolVersions, this.db.runRevisions, this.db.reports, this.db.inferenceEvents],
        async () => {
          if (Array.isArray(bundle?.historicalVersions)) {
            for (const hv of bundle.historicalVersions) {
              await this.db.protocolVersions.put(hv);
            }
          }
          if (Array.isArray(bundle?.historicalRevisions)) {
            for (const hr of bundle.historicalRevisions) {
              await this.db.runRevisions.put(hr);
            }
          }
          if (Array.isArray(bundle?.reports)) {
            for (const rep of bundle.reports) {
              await this.db.reports.put(rep);
            }
          }
          if (Array.isArray(bundle?.inferenceEvents)) {
            for (const ie of bundle.inferenceEvents) {
              await this.db.inferenceEvents.put(ie);
            }
          }
        }
      );
    }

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

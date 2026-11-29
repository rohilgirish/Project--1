import { LabTraceDatabase } from './database';
import { WorkspaceState } from '../../domain/models/types';
import { createSeedWorkspace } from '../../domain/models/seed';
import { dataUrlToBlob, computeContentHash } from './blobUtils';

const LEGACY_STORAGE_KEY = 'labtrace.workspace.v1';

export class MigrationService {
  constructor(private db: LabTraceDatabase) {}

  /**
   * Performs an idempotent migration from localStorage to Dexie IndexedDB.
   * If legacy data exists and has not been migrated, it is imported atomically.
   * If database is fresh and has no records, it seeds from createSeedWorkspace().
   */
  public async ensureMigrated(): Promise<void> {
    const settings = await this.db.settings.get('app_settings');
    if (settings && settings.schemaVersion >= 1) {
      return;
    }

    let sourceWorkspace: WorkspaceState | null = null;

    if (typeof localStorage !== 'undefined') {
      try {
        const rawLegacy = localStorage.getItem(LEGACY_STORAGE_KEY);
        if (rawLegacy) {
          const parsed = JSON.parse(rawLegacy);
          if (parsed && Array.isArray(parsed.protocols) && Array.isArray(parsed.runs)) {
            sourceWorkspace = parsed as WorkspaceState;
          }
        }
      } catch (err) {
        console.warn('Failed to parse legacy workspace from localStorage:', err);
      }
    }

    if (!sourceWorkspace) {
      sourceWorkspace = createSeedWorkspace();
    }

    await this.importWorkspaceToDb(sourceWorkspace, true);
  }

  /**
   * Imports a WorkspaceState structure into Dexie.
   * Asynchronous hashing and blob conversions are precomputed before opening the write transaction.
   */
  public async importWorkspaceToDb(workspace: WorkspaceState, isInitialMigration: boolean = false): Promise<void> {
    const now = new Date().toISOString();

    // 1. Precompute protocol hashes
    const preparedProtocols: Array<{
      protocol: any;
      version: any;
    }> = [];

    for (const p of workspace.protocols) {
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

    // 2. Precompute runs, evidence blobs and hashes
    const preparedRuns: Array<{
      run: any;
      revision: any;
      measurements: any[];
      evidence: any[];
      findings: any[];
      reviews: any[];
    }> = [];

    for (const r of workspace.runs) {
      const protoVersionId = `PV-${r.protocolId}-v${r.protocolVersion || '1.0'}`;
      const revNumber = 1;
      const revId = `REV-${r.id}-${revNumber}`;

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
      if (Array.isArray(r.measurements)) {
        let trialIdx = 1;
        for (const m of r.measurements) {
          measurements.push({
            id: m.id || `m-${r.id}-${trialIdx}`,
            runId: r.id,
            stepId: 'S3',
            trialNumber: trialIdx++,
            v: m.v,
            i: m.i,
            recordedAt: r.updated || now,
          });
        }
      }

      // Evidence Blobs & Hashes
      const evidenceList: any[] = [];
      if (Array.isArray(r.evidence)) {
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
      }

      // Findings
      const findingsList: any[] = [];
      if (Array.isArray(r.findings)) {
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
      }

      // Reviews
      const reviewsList: any[] = [];
      if (Array.isArray(r.reviews)) {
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
      }

      preparedRuns.push({
        run: {
          id: r.id,
          protocolVersionId: protoVersionId,
          protocolId: r.protocolId,
          title: r.title,
          status: r.status,
          resistor: r.resistor || '',
          settings: r.settings || '',
          notes: r.notes || '',
          revisionNumber: revNumber,
          createdAt: r.created || now,
          updatedAt: r.updated || now,
        },
        revision: {
          id: revId,
          runId: r.id,
          revisionNumber: revNumber,
          createdAt: r.updated || now,
          contentHash,
          snapshot,
        },
        measurements,
        evidence: evidenceList,
        findings: findingsList,
        reviews: reviewsList,
      });
    }

    // 3. Precompute inference events from audit logs
    const preparedLogs: any[] = [];
    if (Array.isArray(workspace.logs)) {
      for (const l of workspace.logs) {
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

    // 4. Atomic transaction with pure, synchronous-like database writes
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
        for (const p of preparedProtocols) {
          await this.db.protocols.put(p.protocol);
          await this.db.protocolVersions.put(p.version);
        }

        for (const r of preparedRuns) {
          await this.db.runs.put(r.run);
          await this.db.runRevisions.put(r.revision);

          for (const m of r.measurements) {
            await this.db.measurements.put(m);
          }
          for (const ev of r.evidence) {
            await this.db.evidence.put(ev);
          }
          for (const f of r.findings) {
            await this.db.findings.put(f);
          }
          for (const rev of r.reviews) {
            await this.db.reviewEvents.put(rev);
          }
        }

        for (const l of preparedLogs) {
          await this.db.inferenceEvents.put(l);
        }

        await this.db.settings.put({
          id: 'app_settings',
          schemaVersion: 1,
          cloudPrivacyConsent: Boolean(workspace.cloudPrivacyConsent),
          legacyMigratedAt: isInitialMigration ? now : undefined,
          updatedAt: now,
        });
      }
    );
  }
}

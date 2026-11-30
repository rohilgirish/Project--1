import { LabTraceDatabase } from './database';
import { WorkspaceState, ExperimentRun } from '../../domain/models/types';
import { createSeedWorkspace, generateCatalogueProtocols } from '../../domain/models/seed';
import { dataUrlToBlob, computeContentHash } from './blobUtils';
import { WorkspaceStateSchema } from '../../domain/schemas/entitySchemas';
import { labCases, evaluateCase } from '../../features/labCatalog/cases';

const LEGACY_STORAGE_KEY = 'labtrace.workspace.v1';
const CORRUPT_BACKUP_KEY = 'labtrace.workspace.v1.corrupt_backup';

export class MigrationService {
  constructor(private db: LabTraceDatabase) {}

  /**
   * Performs an idempotent migration from localStorage to Dexie IndexedDB.
   * If legacy data exists and is valid, it is imported atomically into IndexedDB.
   * If legacy data is corrupt or fails schema validation, IT FAILS CLOSED without overwriting
   * and preserves the corrupt backup under a separate key.
   * Only if NO legacy data exists at all does it seed from createSeedWorkspace().
   */
  public async ensureMigrated(): Promise<void> {
    const settings = await this.db.settings.get('app_settings');
    const now = new Date().toISOString();

    if (settings && settings.schemaVersion >= 2) {
      return;
    }

    if (settings && settings.schemaVersion === 1) {
      // V1 -> V2 Migration: Pre-compute hashes outside transaction to avoid PrematureCommitError
      const catalogueProtocols = generateCatalogueProtocols();
      const protoHashMap = new Map<string, string>();
      for (const p of catalogueProtocols) {
        const hash = await computeContentHash(
          JSON.stringify({
            steps: p.steps,
            nominal: p.nominal,
            tolerance: p.tolerancePercent,
            trials: p.requiredTrials,
          })
        );
        protoHashMap.set(p.id, hash);
      }

      // Pre-process any existing LocalStorage catalogue drafts outside the transaction
      interface PreparedDraft {
        caseId: string;
        labCase: (typeof labCases)[number];
        draft: { trials: string[][]; notes?: string };
        evalResults: ReturnType<typeof evaluateCase>[];
        snapshot: ExperimentRun;
        contentHash: string;
      }
      const preparedDrafts: PreparedDraft[] = [];
      interface UnresolvedDraft {
        key: string;
        caseId: string;
        error: string;
        recoveryKey: string;
      }
      const unresolvedDrafts: UnresolvedDraft[] = [];

      if (typeof localStorage !== 'undefined') {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith('labtrace.training.v1.')) {
            const caseId = key.replace('labtrace.training.v1.', '');
            const rawDraft = localStorage.getItem(key);
            if (rawDraft) {
              try {
                let draft: any;
                try {
                  draft = JSON.parse(rawDraft);
                } catch (jsonErr: any) {
                  throw new Error(`Corrupted JSON: ${jsonErr?.message || jsonErr}`);
                }

                const labCase = labCases.find((c) => c.id === caseId);
                if (!labCase) {
                  throw new Error(`Unrecognized case template ID "${caseId}".`);
                }
                if (!draft || typeof draft !== 'object' || !Array.isArray(draft.trials) || draft.trials.length !== 3) {
                  throw new Error(`Invalid trial structure: expected 3 trials, found ${Array.isArray(draft?.trials) ? draft.trials.length : typeof draft?.trials}.`);
                }
                if (
                  !draft.trials.every(
                    (row: unknown) =>
                      Array.isArray(row) &&
                      row.length === labCase.fields.length &&
                      row.every((val) => typeof val === 'string')
                  )
                ) {
                  throw new Error(`Field schema mismatch: expected ${labCase.fields.length} string fields per trial.`);
                }

                const runId = `LT-DRAFT-${caseId}`;
                const protoId = `P-${caseId}`;
                const protoRecord = catalogueProtocols.find((p) => p.id === protoId);
                const evalResults = draft.trials.map((t: string[]) => evaluateCase(labCase, t));

                const fullSnapshot: ExperimentRun = {
                  id: runId,
                  title: labCase.title,
                  discipline: labCase.discipline,
                  protocolId: protoId,
                  protocolVersion: '1.0',
                  protocolSnapshot: protoRecord,
                  status: 'Draft',
                  resistor: '',
                  settings: '',
                  notes: draft.notes || labCase.note,
                  measurements: [],
                  evidence: [],
                  findings: [],
                  reviews: [],
                  checks: [],
                  templateId: caseId,
                  formula: labCase.formula,
                  target: labCase.target,
                  tolerance: labCase.tolerance,
                  toleranceKind: labCase.toleranceKind,
                  unit: labCase.unit,
                  fields: labCase.fields,
                  trials: draft.trials,
                  trialResults: evalResults,
                  assumptions: [labCase.note],
                  created: now,
                  updated: now,
                };

                const contentHash = await computeContentHash(JSON.stringify(fullSnapshot));
                preparedDrafts.push({
                  caseId,
                  labCase,
                  draft,
                  evalResults,
                  snapshot: fullSnapshot,
                  contentHash,
                });
              } catch (draftErr: any) {
                const recoveryKey = `labtrace.recovery.${caseId}`;
                localStorage.setItem(recoveryKey, rawDraft);
                unresolvedDrafts.push({
                  key,
                  caseId,
                  error: draftErr?.message || String(draftErr),
                  recoveryKey,
                });
                console.warn(`Unresolved draft ${key} preserved under ${recoveryKey}:`, draftErr);
              }
            }
          }
        }
      }

      // Do not mark migration complete if invalid drafts remain unresolved
      if (unresolvedDrafts.length > 0) {
        const issues = unresolvedDrafts.map((u) => `${u.caseId} (${u.error})`).join('; ');
        throw new Error(
          `Migration halted: ${unresolvedDrafts.length} catalogue draft(s) could not be verified and require manual review. Raw records preserved under labtrace.recovery.* for recovery. Issues: ${issues}`
        );
      }

      // Execute database writes in an atomic transaction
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
          // Seed missing catalogue protocols by checking exact IDs
          for (const p of catalogueProtocols) {
            const existing = await this.db.protocols.get(p.id);
            if (!existing) {
              const versionId = `PV-${p.id}-v${p.version || '1.0'}`;
              const sourceHash = protoHashMap.get(p.id) || '';
              await this.db.protocols.put({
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
              });
              await this.db.protocolVersions.put({
                id: versionId,
                protocolId: p.id,
                version: p.version || '1.0',
                description: p.description,
                steps: p.steps,
                requiredTrials: p.requiredTrials,
                nominal: p.nominal ?? 0,
                tolerancePercent: p.tolerancePercent ?? 0,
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
              });
            }
          }

          // Migrate prepared drafts into Dexie
          for (const item of preparedDrafts) {
            const existingRun = await this.db.runs.filter((r) => r.templateId === item.caseId).first();
            if (!existingRun) {
              const runId = `LT-DRAFT-${item.caseId}`;
              const protoId = `P-${item.caseId}`;
              const protoVersionId = `PV-${protoId}-v1.0`;
              await this.db.runs.put({
                id: runId,
                title: item.labCase.title,
                discipline: item.labCase.discipline,
                protocolId: protoId,
                protocolVersionId: protoVersionId,
                revisionNumber: 1,
                createdAt: now,
                updatedAt: now,
                status: 'Draft',
                resistor: '',
                settings: '',
                notes: item.draft.notes || item.labCase.note,
                templateId: item.caseId,
                formula: item.labCase.formula,
                target: item.labCase.target,
                tolerance: item.labCase.tolerance,
                toleranceKind: item.labCase.toleranceKind,
                unit: item.labCase.unit,
                fields: item.labCase.fields,
                trials: item.draft.trials,
                trialResults: item.evalResults,
                assumptions: [item.labCase.note],
              });
              await this.db.runRevisions.put({
                id: `REV-${runId}-1`,
                runId,
                revisionNumber: 1,
                contentHash: item.contentHash,
                createdAt: now,
                snapshot: item.snapshot,
              });
            }
          }

          // Mark migration complete only after all transactional writes succeed
          await this.db.settings.put({
            ...settings,
            schemaVersion: 2,
            updatedAt: now,
          });
        }
      );
      return;
    }

    let sourceWorkspace: WorkspaceState | null = null;

    if (typeof localStorage !== 'undefined') {
      const rawLegacy = localStorage.getItem(LEGACY_STORAGE_KEY);
      if (rawLegacy !== null) {
        let parsed: unknown;
        try {
          parsed = JSON.parse(rawLegacy);
        } catch (jsonErr: any) {
          // Preserve corrupt raw string and fail closed
          localStorage.setItem(CORRUPT_BACKUP_KEY, rawLegacy);
          throw new Error(
            `Legacy workspace migration failed: Corrupt JSON syntax. Preserved raw backup under ${CORRUPT_BACKUP_KEY}. ${jsonErr?.message || jsonErr}`
          );
        }

        const validation = WorkspaceStateSchema.safeParse(parsed);
        if (!validation.success) {
          localStorage.setItem(CORRUPT_BACKUP_KEY, rawLegacy);
          throw new Error(
            `Legacy workspace migration failed: Schema validation error: ${validation.error.message}. Preserved raw backup under ${CORRUPT_BACKUP_KEY}.`
          );
        }

        sourceWorkspace = validation.data;
      }
    }

    // Only seed if no legacy data was present
    if (!sourceWorkspace) {
      sourceWorkspace = createSeedWorkspace();
    } else {
      // If legacy workspace is being migrated from V1, ensure all 100 multidisciplinary protocols exist
      const existingIds = new Set(sourceWorkspace.protocols.map((p) => p.id));
      const catalogueProtocols = generateCatalogueProtocols();
      for (const p of catalogueProtocols) {
        if (!existingIds.has(p.id)) {
          sourceWorkspace.protocols.push(p);
        }
      }
    }

    // Also migrate any existing LocalStorage catalogue drafts into initial workspace
    if (typeof localStorage !== 'undefined') {
      try {
        for (let i = 0; i < localStorage.length; i++) {
          const key = localStorage.key(i);
          if (key && key.startsWith('labtrace.training.v1.')) {
            const caseId = key.replace('labtrace.training.v1.', '');
            const rawDraft = localStorage.getItem(key);
            if (rawDraft && sourceWorkspace) {
              const draft = JSON.parse(rawDraft);
              if (draft && Array.isArray(draft.trials) && !sourceWorkspace.runs.some((r) => r.templateId === caseId)) {
                const labCase = labCases.find((c) => c.id === caseId);
                if (labCase) {
                  const runId = `LT-DRAFT-${caseId}`;
                  const protoId = `P-${caseId}`;
                  const evalResults = draft.trials.map((t: string[]) => evaluateCase(labCase, t));
                  sourceWorkspace.runs.push({
                    id: runId,
                    title: labCase.title,
                    discipline: labCase.discipline,
                    protocolId: protoId,
                    protocolVersion: '1.0',
                    created: now,
                    updated: now,
                    date: now,
                    status: 'Draft',
                    measurements: [],
                    evidence: [],
                    findings: [],
                    reviews: [],
                    notes: draft.notes || labCase.note,
                    checks: [],
                    templateId: caseId,
                    formula: labCase.formula,
                    target: labCase.target,
                    tolerance: labCase.tolerance,
                    toleranceKind: labCase.toleranceKind,
                    unit: labCase.unit,
                    fields: labCase.fields,
                    trials: draft.trials,
                    trialResults: evalResults,
                    assumptions: labCase.note,
                  } as any);
                }
              }
            }
          }
        }
      } catch {
        // Non-blocking draft migration
      }
    }

    await this.importWorkspaceToDb(sourceWorkspace, true);
  }

  /**
   * Imports a WorkspaceState structure into Dexie.
   * Uses globally unique scoped IDs (${runId}:${itemId}) to prevent collisions.
   * Precomputes all hashes and Blobs before the write transaction.
   */
  public async importWorkspaceToDb(workspace: WorkspaceState, isInitialMigration: boolean = false): Promise<void> {
    const now = new Date().toISOString();

    // 1. Precompute protocol versions & hashes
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

    // 2. Precompute runs, scoped measurements, scoped evidence, scoped findings, reviews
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

      const matchedProto =
        workspace.protocols.find((p) => p.id === r.protocolId) ||
        (r.templateId ? workspace.protocols.find((p) => p.templateId === r.templateId) : undefined);

      const snapshot = {
        id: r.id,
        title: r.title,
        protocolId: r.protocolId,
        protocolVersion: r.protocolVersion,
        protocolSnapshot: r.protocolSnapshot || matchedProto,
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
      if (Array.isArray(r.measurements)) {
        let trialIdx = 1;
        for (const m of r.measurements) {
          const rawId = m.id || `m${trialIdx}`;
          measurements.push({
            id: `${r.id}:${rawId}`,
            measurementId: rawId,
            runId: r.id,
            stepId: 'S3',
            trialNumber: trialIdx++,
            v: m.v,
            i: m.i,
            recordedAt: r.updated || now,
          });
        }
      }

      // Evidence: Scoped ID ${r.id}:${ev.id}
      const evidenceList: any[] = [];
      if (Array.isArray(r.evidence)) {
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
      }

      // Findings: Scoped ID ${r.id}:${f.id}
      const findingsList: any[] = [];
      if (Array.isArray(r.findings)) {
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
      }

      // Reviews: Scoped ID ${r.id}:${rev.id}
      const reviewsList: any[] = [];
      if (Array.isArray(r.reviews)) {
        for (const rev of r.reviews) {
          reviewsList.push({
            id: `${r.id}:${rev.id}`,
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
        revision: {
          id: revId,
          runId: r.id,
          revisionNumber: revNumber,
          createdAt: r.updated || now,
          contentHash,
          evidenceHashes: evidenceList.map(ev => ({ id: ev.evidenceId, hash: ev.contentHash })),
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

    // 4. Atomic transaction with pure Dexie operations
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
          schemaVersion: 2,
          cloudPrivacyConsent: Boolean(workspace.cloudPrivacyConsent),
          legacyMigratedAt: isInitialMigration ? now : undefined,
          updatedAt: now,
        });
      }
    );
  }
}

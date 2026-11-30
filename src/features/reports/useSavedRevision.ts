import { useEffect, useState } from 'react';
import { db, type LabTraceDatabase, type RunRevisionRecord } from '../../services/persistence/database';
import { computeContentHash, dataUrlToBlob } from '../../services/persistence/blobUtils';
import type { ExperimentRun } from '../../domain/models/types';

function canonical(value: unknown): string {
  return JSON.stringify(value, (_key, item) => item && typeof item === 'object' && !Array.isArray(item)
    ? Object.fromEntries(Object.entries(item).sort(([a],[b]) => a.localeCompare(b))) : item);
}
function normalized(run: ExperimentRun) {
  return {
    id: run.id,
    title: run.title,
    protocolId: run.protocolId,
    protocolVersion: run.protocolVersion,
    status: run.status,
    resistor: run.resistor || '',
    settings: run.settings || '',
    notes: run.notes || '',
    measurements: run.measurements || [],
    templateId: run.templateId || '',
    formula: run.formula || '',
    unit: run.unit || '',
    target: run.target ?? null,
    tolerance: run.tolerance ?? null,
    toleranceKind: run.toleranceKind || 'absolute',
    fields: run.fields || [],
    trials: run.trials || [],
    assumptions: Array.isArray(run.assumptions) ? run.assumptions.join(';') : (run.assumptions || ''),
    protocolSnapshot: run.protocolSnapshot
      ? {
          id: run.protocolSnapshot.id,
          title: run.protocolSnapshot.title,
          version: run.protocolSnapshot.version,
          formula: run.protocolSnapshot.formula || '',
          unit: run.protocolSnapshot.unit || '',
          target: run.protocolSnapshot.target ?? null,
          tolerance: run.protocolSnapshot.tolerance ?? null,
          toleranceKind: run.protocolSnapshot.toleranceKind || 'absolute',
          fields: run.protocolSnapshot.fields || [],
          requiredTrials: run.protocolSnapshot.requiredTrials || 3,
        }
      : null,
    findings: [...(run.findings || [])]
      .map((f) => ({
        id: f.id,
        step: f.step,
        title: f.title,
        detail: f.detail,
        status: f.status,
        reviewNote: f.reviewNote || '',
        source: f.source || '',
        evidenceIds: [...(f.evidenceIds || [])].sort(),
      }))
      .sort((a, b) => a.id.localeCompare(b.id)),
    reviews: [...(run.reviews || [])]
      .map((rev) => ({
        id: rev.id,
        findingId: rev.findingId,
        oldStatus: rev.oldStatus || '',
        newStatus: rev.newStatus,
        reviewerNote: rev.reviewerNote || '',
      }))
      .sort((a, b) => a.id.localeCompare(b.id)),
  };
}

export type RevisionVerificationStatus =
  | 'hydrating'
  | 'saving'
  | 'verified'
  | 'legacy_missing'
  | 'integrity_mismatch'
  | 'unsaved_draft';

export interface RevisionVerificationResult {
  status: RevisionVerificationStatus;
  revision: RunRevisionRecord | null;
  message: string;
}

export async function verifySavedRevision(
  run: ExperimentRun,
  database: LabTraceDatabase = db
): Promise<RevisionVerificationResult> {
  const result = await database.transaction('r', [database.runs, database.runRevisions, database.evidence], async () => {
    const saved = await database.runs.get(run.id);
    if (!saved) return { kind: 'legacy_missing' as const };
    if (saved.protocolVersionId !== `PV-${run.protocolId}-v${run.protocolVersion}`) {
      return { kind: 'unsaved_draft' as const };
    }
    const revision = await database.runRevisions.get(`REV-${run.id}-${saved.revisionNumber}`);
    const evidence = await database.evidence.where('runId').equals(run.id).toArray();
    return revision ? { kind: 'found' as const, revision, evidence } : { kind: 'legacy_missing' as const };
  });

  if (result.kind === 'legacy_missing') {
    return {
      status: 'legacy_missing',
      revision: null,
      message: 'Legacy or unpersisted record missing a saved revision in IndexedDB. Save the run to create a verified revision.',
    };
  }
  if (result.kind === 'unsaved_draft') {
    return {
      status: 'unsaved_draft',
      revision: null,
      message: 'Unsaved protocol or run draft detected. Save the run before generating a strict passport.',
    };
  }

  const { revision, evidence } = result;
  if (
    revision.runId !== run.id ||
    (await computeContentHash(JSON.stringify(revision.snapshot))) !== revision.contentHash
  ) {
    return {
      status: 'integrity_mismatch',
      revision: null,
      message: 'Revision integrity mismatch: stored SHA-256 digest does not match the saved snapshot.',
    };
  }
  if (canonical(normalized(run)) !== canonical(normalized(revision.snapshot as ExperimentRun))) {
    return {
      status: 'unsaved_draft',
      revision: null,
      message: 'Run has unsaved modifications since its last saved revision. Save the run to verify a new revision.',
    };
  }
  if (evidence.length !== run.evidence.length || (evidence.length > 0 && !revision.evidenceHashes)) {
    return {
      status: 'unsaved_draft',
      revision: null,
      message: 'Evidence attachments differ from the last saved revision. Save the run to verify.',
    };
  }
  for (const item of run.evidence) {
    const saved = evidence.find((e) => (e.evidenceId || e.id) === item.id);
    if (!saved || saved.filename !== item.name || saved.stepId !== item.step || saved.mimeType !== item.type || saved.createdAt !== item.created) {
      return {
        status: 'unsaved_draft',
        revision: null,
        message: 'Evidence metadata differs from the saved revision. Save the run to update.',
      };
    }
    const blob = item.dataUrl ? await dataUrlToBlob(item.dataUrl) : new Blob([item.text || ''], { type: item.type });
    const hash = await computeContentHash(blob);
    if (
      hash !== saved.contentHash ||
      hash !== (await computeContentHash(saved.blob)) ||
      !revision.evidenceHashes?.some((e) => e.id === item.id && e.hash === hash)
    ) {
      return {
        status: 'integrity_mismatch',
        revision: null,
        message: 'Evidence SHA-256 digest mismatch against stored database record.',
      };
    }
  }

  return {
    status: 'verified',
    revision,
    message: `Verified revision ${revision.id}`,
  };
}

/** Verify the revision actually exists and represents this run's saved data. No fabricated IDs. */
export async function readSavedRevision(run: ExperimentRun, database: LabTraceDatabase = db): Promise<RunRevisionRecord | null> {
  const res = await verifySavedRevision(run, database);
  return res.revision;
}

export function useSavedRevisionStatus(
  run: ExperimentRun | undefined,
  isHydrating: boolean,
  saveStatus: 'idle' | 'saving' | 'saved' | 'error'
): RevisionVerificationResult {
  const [state, setState] = useState<{ run?: ExperimentRun; res: RevisionVerificationResult }>({
    res: { status: 'hydrating', revision: null, message: 'Hydrating workspace...' },
  });

  useEffect(() => {
    let active = true;
    if (isHydrating) {
      setState({ run, res: { status: 'hydrating', revision: null, message: 'Loading workspace from IndexedDB...' } });
      return;
    }
    if (saveStatus === 'saving') {
      setState({ run, res: { status: 'saving', revision: null, message: 'Saving revision to IndexedDB...' } });
      return;
    }
    if (!run) {
      setState({ run: undefined, res: { status: 'unsaved_draft', revision: null, message: 'No run selected.' } });
      return;
    }

    verifySavedRevision(run)
      .then((res) => {
        if (active) setState({ run, res });
      })
      .catch(() => {
        if (active) {
          setState({
            run,
            res: {
              status: 'integrity_mismatch',
              revision: null,
              message: 'Unable to verify saved revision from IndexedDB.',
            },
          });
        }
      });

    return () => {
      active = false;
    };
  }, [run, isHydrating, saveStatus]);

  if (isHydrating) return { status: 'hydrating', revision: null, message: 'Loading workspace from IndexedDB...' };
  if (saveStatus === 'saving') return { status: 'saving', revision: null, message: 'Saving revision to IndexedDB...' };
  if (!run || state.run !== run) {
    return { status: 'hydrating', revision: null, message: 'Verifying saved revision...' };
  }
  return state.res;
}

export function useSavedRevision(run: ExperimentRun | undefined, canRead: boolean) {
  const [result, setResult] = useState<{ run: ExperimentRun; revision: RunRevisionRecord | null } | null>(null);
  useEffect(() => {
    let active = true;
    setResult(null);
    if (run && canRead) {
      readSavedRevision(run)
        .then((revision) => {
          if (active) setResult({ run, revision });
        })
        .catch(() => {
          if (active) setResult({ run, revision: null });
        });
    }
    return () => {
      active = false;
    };
  }, [run, canRead]);
  return canRead && result?.run === run ? result?.revision ?? null : null;
}

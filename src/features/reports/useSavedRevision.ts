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

/** Verify the revision actually exists and represents this run's saved data. No fabricated IDs. */
export async function readSavedRevision(run: ExperimentRun, database: LabTraceDatabase = db): Promise<RunRevisionRecord | null> {
  const result = await database.transaction('r', [database.runs, database.runRevisions, database.evidence], async () => {
    const saved = await database.runs.get(run.id);
    if (!saved || saved.protocolVersionId !== `PV-${run.protocolId}-v${run.protocolVersion}`) return null;
    const revision = await database.runRevisions.get(`REV-${run.id}-${saved.revisionNumber}`);
    const evidence = await database.evidence.where('runId').equals(run.id).toArray();
    return revision ? { revision, evidence } : null;
  });
  if (!result) return null;
  const {revision, evidence} = result;
  if (revision.runId !== run.id || await computeContentHash(JSON.stringify(revision.snapshot)) !== revision.contentHash) return null;
  if (canonical(normalized(run)) !== canonical(normalized(revision.snapshot as ExperimentRun))) return null;
  if (evidence.length !== run.evidence.length) return null;
  if (evidence.length && !revision.evidenceHashes) return null;
  for (const item of run.evidence) {
    const saved = evidence.find(e => (e.evidenceId || e.id) === item.id);
    if (!saved || saved.filename !== item.name || saved.stepId !== item.step || saved.mimeType !== item.type || saved.createdAt !== item.created) return null;
    const blob = item.dataUrl ? await dataUrlToBlob(item.dataUrl) : new Blob([item.text || ''], {type:item.type});
    const hash = await computeContentHash(blob);
    if (hash !== saved.contentHash || hash !== await computeContentHash(saved.blob) ||
        !revision.evidenceHashes?.some(e => e.id === item.id && e.hash === hash)) return null;
  }
  return revision;
}

export function useSavedRevision(run: ExperimentRun | undefined, canRead: boolean) {
  const [result, setResult] = useState<{run: ExperimentRun; revision: RunRevisionRecord | null} | null>(null);
  useEffect(() => {
    let active = true;
    setResult(null);
    if (run && canRead) {
      readSavedRevision(run).then(revision => { if (active) setResult({run,revision}); })
        .catch(() => { if (active) setResult({run,revision:null}); });
    }
    return () => { active = false; };
  }, [run,canRead]);
  return canRead && result?.run === run ? result?.revision ?? null : null;
}

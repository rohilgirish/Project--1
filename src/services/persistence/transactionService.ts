import { LabTraceDatabase } from './database';
import { ExperimentRun } from '../../domain/models/types';
import { computeContentHash } from './blobUtils';

export class TransactionService {
  constructor(private db: LabTraceDatabase) {}

  /**
   * Atomically records a new immutable revision snapshot for an experiment run.
   * Allocates the sequential revision number inside the transaction using .add() to guarantee immutability.
   */
  public async commitRunRevision(run: ExperimentRun): Promise<number> {
    const snapshot = {
      id: run.id,
      title: run.title,
      protocolId: run.protocolId,
      protocolVersion: run.protocolVersion,
      status: run.status,
      resistor: run.resistor,
      settings: run.settings,
      notes: run.notes,
      measurements: run.measurements,
      findings: run.findings,
      reviews: run.reviews,
      checks: run.checks,
      evidenceRefs: run.evidence.map((e) => ({ id: e.id, name: e.name, type: e.type, created: e.created })),
    };

    const contentHash = await computeContentHash(JSON.stringify(snapshot));
    const now = new Date().toISOString();

    return await this.db.transaction('rw', [this.db.runs, this.db.runRevisions], async () => {
      const existingRevisions = await this.db.runRevisions
        .where('runId')
        .equals(run.id)
        .toArray();

      const nextRevNum = existingRevisions.length > 0
        ? Math.max(...existingRevisions.map((r) => r.revisionNumber)) + 1
        : 1;

      const revId = `REV-${run.id}-${nextRevNum}`;

      // Use add() to strictly prevent accidental overwrite of existing revision records
      await this.db.runRevisions.add({
        id: revId,
        runId: run.id,
        revisionNumber: nextRevNum,
        createdAt: now,
        contentHash,
        snapshot,
      });

      const existingRun = await this.db.runs.get(run.id);
      if (existingRun) {
        await this.db.runs.update(run.id, {
          revisionNumber: nextRevNum,
          updatedAt: now,
        });
      }

      return nextRevNum;
    });
  }

  /**
   * Retrieves revision history for a run sorted strictly by revision number.
   */
  public async getRunRevisions(runId: string) {
    return await this.db.runRevisions
      .where('runId')
      .equals(runId)
      .sortBy('revisionNumber');
  }
}

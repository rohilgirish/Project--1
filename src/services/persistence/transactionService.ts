import { LabTraceDatabase } from './database';
import { ExperimentRun } from '../../domain/models/types';
import { computeContentHash } from './blobUtils';

export class TransactionService {
  constructor(private db: LabTraceDatabase) {}

  /**
   * Atomically records a new immutable revision snapshot for an experiment run.
   */
  public async commitRunRevision(run: ExperimentRun): Promise<number> {
    // 1. Prepare and compute content hash outside of the transaction to prevent premature commit
    const existingRevisions = await this.db.runRevisions
      .where('runId')
      .equals(run.id)
      .toArray();

    const nextRevNum = existingRevisions.length > 0
      ? Math.max(...existingRevisions.map((r) => r.revisionNumber)) + 1
      : 1;

    const revId = `REV-${run.id}-${nextRevNum}`;
    const now = new Date().toISOString();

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
    };

    const contentHash = await computeContentHash(JSON.stringify(snapshot));

    // 2. Perform fast, pure Dexie write operations inside atomic transaction
    await this.db.transaction('rw', [this.db.runs, this.db.runRevisions], async () => {
      await this.db.runRevisions.put({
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
    });

    return nextRevNum;
  }

  /**
   * Retrieves revision history for a run.
   */
  public async getRunRevisions(runId: string) {
    return await this.db.runRevisions
      .where('runId')
      .equals(runId)
      .sortBy('revisionNumber');
  }
}

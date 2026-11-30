export type ReviewStatus = 'Open' | 'Confirmed' | 'Corrected' | 'Dismissed' | 'Reopened';
export type ReviewAction = 'confirm' | 'correct' | 'dismiss' | 'reopen';

export interface ReviewFinding {
  id: string;
  runId: string;
  status: ReviewStatus;
  revision: number;
  evidenceIds: readonly string[];
}
export interface ReviewCommand {
  action: ReviewAction;
  expectedRevision: number;
  rationale: string;
  correctionRevisionId?: string;
}
export interface ReviewEvent {
  id: string;
  findingId: string;
  runId: string;
  previousStatus: ReviewStatus;
  newStatus: ReviewStatus;
  previousRevision: number;
  newRevision: number;
  rationale: string;
  evidenceIds: readonly string[];
  correctionRevisionId?: string;
  createdAt: string;
}

const transitions: Record<ReviewStatus, Partial<Record<ReviewAction, ReviewStatus>>> = {
  Open: { confirm: 'Confirmed', dismiss: 'Dismissed' },
  Confirmed: { correct: 'Corrected', dismiss: 'Dismissed', reopen: 'Reopened' },
  Corrected: { reopen: 'Reopened' },
  Dismissed: { reopen: 'Reopened' },
  Reopened: { confirm: 'Confirmed', dismiss: 'Dismissed' },
};

export function allowedReviewActions(status: ReviewStatus): ReviewAction[] {
  return Object.keys(transitions[status] ?? {}) as ReviewAction[];
}

/** Pure transition. Persist returned finding and event in the SAME database transaction. */
export function transitionReview(finding: ReviewFinding, command: ReviewCommand,
  eventId: string, createdAt: string): { finding: ReviewFinding; event: ReviewEvent } {
  if (!eventId.trim() || !finding.id.trim() || !finding.runId.trim() ||
      !Number.isFinite(Date.parse(createdAt))) throw new Error('Missing event identity or time.');
  if (!Number.isSafeInteger(finding.revision) || finding.revision < 0 ||
      finding.revision >= Number.MAX_SAFE_INTEGER ||
      command.expectedRevision !== finding.revision) throw new Error('Stale finding revision; refresh before review.');
  const newStatus = transitions[finding.status]?.[command.action];
  if (!newStatus) throw new Error('Review transition not permitted.');
  const rationale = command.rationale.trim();
  if (!rationale || rationale.length > 4000) throw new Error('Provide a review rationale (1–4000 characters).');
  const correctionRevisionId = command.correctionRevisionId?.trim();
  if (command.action === 'correct' && !correctionRevisionId) throw new Error('A correction must reference a saved run revision.');
  if (command.action !== 'correct' && correctionRevisionId) throw new Error('Unexpected correction revision.');
  const evidenceIds = [...new Set(finding.evidenceIds)];
  if (evidenceIds.some(id => !id.trim())) throw new Error('Invalid evidence reference.');
  const next = { ...finding, status: newStatus, revision: finding.revision + 1, evidenceIds: [...evidenceIds] };
  const event: ReviewEvent = {
    id: eventId, findingId: finding.id, runId: finding.runId,
    previousStatus: finding.status, newStatus, previousRevision: finding.revision,
    newRevision: next.revision, rationale, evidenceIds: [...evidenceIds], createdAt,
    ...(correctionRevisionId ? { correctionRevisionId } : {}),
  };
  return { finding: next, event };
}

/** A confirmed problem is still unresolved. Review acknowledgement is not scientific correction. */
export function isOutstanding(status: ReviewStatus): boolean {
  return status === 'Open' || status === 'Confirmed' || status === 'Reopened';
}

/** Detect duplicate IDs, broken event chains and inconsistent final status; not tamper proof. */
export function validateReviewHistory(initial: ReviewFinding, events: readonly ReviewEvent[],
  current: ReviewFinding): { ok: boolean; errors: string[] } {
  const errors: string[] = [];
  let state = initial.status;
  let revision = initial.revision;
  const ids = new Set<string>();
  if (initial.id !== current.id || initial.runId !== current.runId) errors.push('Finding identity changed.');
  for (const e of events) {
    if (!e.id.trim() || ids.has(e.id)) errors.push('Duplicate or missing event ID.');
    ids.add(e.id);
    if (e.findingId !== initial.id || e.runId !== initial.runId) errors.push('Event identity mismatch.');
    if (e.previousStatus !== state || e.previousRevision !== revision || e.newRevision !== revision + 1)
      errors.push('Broken review event chain.');
    if (!Object.values(transitions[state] ?? {}).includes(e.newStatus)) errors.push('Illegal historical transition.');
    if (!e.rationale.trim() || !Number.isFinite(Date.parse(e.createdAt))) errors.push('Invalid event metadata.');
    if (e.newStatus === 'Corrected' && !e.correctionRevisionId?.trim()) errors.push('Missing correction reference.');
    state = e.newStatus;
    revision = e.newRevision;
  }
  if (state !== current.status || revision !== current.revision) errors.push('History does not match current finding.');
  return { ok: errors.length === 0, errors };
}

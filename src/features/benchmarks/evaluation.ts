/** Measured results only. Blocked and failed executions never count as true negatives. */
export type BenchmarkObservation = {
  id: string;
  expectedIssue: boolean;
  outcome: { status: 'executed'; detectedIssue: boolean; durationMs?: number }
    | { status: 'blocked' | 'error' };
};
const ratio = (n: number, d: number) => d ? n / d : null;

export function evaluateBenchmarks(rows: readonly BenchmarkObservation[]) {
  const ids = new Set<string>();
  let tp=0, tn=0, fp=0, fn=0, blocked=0, errors=0;
  const latencies: number[] = [];
  for (const row of rows) {
    if (!row.id.trim() || ids.has(row.id)) throw new Error('Duplicate or missing benchmark ID.');
    ids.add(row.id);
    if (row.outcome.status === 'blocked') { blocked++; continue; }
    if (row.outcome.status === 'error') { errors++; continue; }
    if (row.outcome.status !== 'executed') throw new Error('Invalid benchmark status.');
    if (row.expectedIssue && row.outcome.detectedIssue) tp++;
    else if (row.expectedIssue) fn++;
    else if (row.outcome.detectedIssue) fp++;
    else tn++;
    const latency = row.outcome.durationMs;
    if (latency !== undefined && Number.isFinite(latency) && latency >= 0) latencies.push(latency);
  }
  const executed = tp+tn+fp+fn;
  const sorted = latencies.sort((a,b) => a-b);
  const middle = Math.floor(sorted.length/2);
  return {
    total: rows.length, executed, blocked, errors, tp, tn, fp, fn,
    executionCoverage: ratio(executed, rows.length),
    precision: ratio(tp,tp+fp), recall: ratio(tp,tp+fn),
    f1: ratio(2*tp,2*tp+fp+fn), accuracy: ratio(tp+tn,executed),
    latencySamples: sorted.length,
    medianLatencyMs: sorted.length ? (sorted.length%2 ? sorted[middle] : sorted[middle-1]/2+sorted[middle]/2) : null,
  };
}

/** The caller supplies the applicable ground-truth fields and exact correctness decisions. */
export function extractionAccuracy(fields: readonly ('correct'|'incorrect'|'unexecuted')[]) {
  const correct = fields.filter(v => v === 'correct').length;
  const evaluated = fields.filter(v => v !== 'unexecuted').length;
  return { total: fields.length, evaluated, correct, accuracy: ratio(correct,evaluated), coverage: ratio(evaluated,fields.length) };
}
export function traceabilityRatio(findings: readonly { applicable: boolean; validRelevantReference: boolean }[]) {
  const eligible = findings.filter(f => f.applicable);
  return { applicable: eligible.length, traced: eligible.filter(f => f.validRelevantReference).length,
    ratio: ratio(eligible.filter(f => f.validRelevantReference).length,eligible.length) };
}

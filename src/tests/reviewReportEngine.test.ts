import { describe, it, expect } from 'vitest';
import { transitionReview, isOutstanding, validateReviewHistory, type ReviewFinding } from '../features/review/reviewEngine';
import { assessInferencePolicy, createConsentGate } from '../features/privacy/inferencePolicy';
import { buildPassport, minimizePassport, comparePassports, type PassportInput } from '../features/reports/passport';
import { evaluateBenchmarks, extractionAccuracy, traceabilityRatio } from '../features/benchmarks/evaluation';

const t = '2026-11-30T00:00:00Z';
const open: ReviewFinding = { id:'F1', runId:'R1', status:'Open', revision:0, evidenceIds:['E1'] };
const fixture: PassportInput = {
  runId:'PRIVATE-RUN', runRevisionId:'PRIVATE-REV', protocolVersionId:'P1-v1', createdAt:t,
  checks:[{id:'S1',satisfied:true},{id:'S2',satisfied:false}],
  trials:[{resistanceOhm:219.8,consistency:'within_tolerance'},{resistanceOhm:null,consistency:'incomplete'}],
  findings:[{id:'F1',status:'Confirmed',evidenceIds:['E1']}], evidenceIds:['E1'],
};

describe('Human review', () => {
  it('confirms a finding but keeps it outstanding', () => {
    const result = transitionReview(open,{action:'confirm',expectedRevision:0,rationale:'Verified discrepancy'},'A1',t);
    expect(result.finding.status).toBe('Confirmed');
    expect(isOutstanding(result.finding.status)).toBe(true);
    expect(open.status).toBe('Open');
    expect(validateReviewHistory(open,[result.event],result.finding).ok).toBe(true);
  });
  it('rejects stale commands', () => expect(() => transitionReview(open,{action:'confirm',expectedRevision:1,rationale:'Review'},'A1',t)).toThrow());
  it('requires a nonempty rationale', () => expect(() => transitionReview(open,{action:'dismiss',expectedRevision:0,rationale:' '},'A1',t)).toThrow());
  it('rejects correcting an open finding directly', () => expect(() => transitionReview(open,{action:'correct',expectedRevision:0,rationale:'Review',correctionRevisionId:'R2'},'A1',t)).toThrow());
  it('requires saved correction revision', () => expect(() => transitionReview({...open,status:'Confirmed'},{action:'correct',expectedRevision:0,rationale:'Correction'},'A1',t)).toThrow());
  it('detects broken event history', () => {
    const r = transitionReview(open,{action:'confirm',expectedRevision:0,rationale:'Review'},'A1',t);
    expect(validateReviewHistory(open,[{...r.event,previousRevision:7}],r.finding).ok).toBe(false);
  });
});

describe('Consent and classification (no live transport)', () => {
  const raw = {dataClass:'private_raw',mode:'ONLY_ON_DEVICE'} as const;
  const summary = {dataClass:'minimized_summary',mode:'ONLY_IN_CLOUD'} as const;
  it('permits local-only raw data', () => expect(assessInferencePolicy(raw).allowed).toBe(true));
  it('prohibits both cloud-capable modes for private data', () => {
    expect(assessInferencePolicy({...raw,mode:'PREFER_ON_DEVICE'}).allowed).toBe(false);
    expect(assessInferencePolicy({...raw,mode:'ONLY_IN_CLOUD'}).allowed).toBe(false);
  });
  it('requires approval for synthetic fallback', () => expect(assessInferencePolicy({dataClass:'synthetic',mode:'PREFER_ON_DEVICE'}).requiresConsent).toBe(true));
  it('consumes a grant only once', async () => {
    const gate = createConsentGate();
    const p = await gate.prepare(summary,'{"count":2}');
    const g = gate.approve(p.id);
    await expect(gate.consume(g,summary,p.exactRequest)).resolves.toBeUndefined();
    await expect(gate.consume(g,summary,p.exactRequest)).rejects.toThrow();
  });
  it('rejects changed requests', async () => {
    const gate = createConsentGate();
    const p = await gate.prepare(summary,'original');
    const g = gate.approve(p.id);
    await expect(gate.consume(g,summary,'changed')).rejects.toThrow();
  });
  it('rejects expired preview', async () => {
    let now=0; const gate=createConsentGate(()=>now);
    const p=await gate.prepare(summary,'original'); now=300001;
    expect(()=>gate.approve(p.id)).toThrow();
  });
  it('rejects private fallback before preparing approval', async () => {
    await expect(createConsentGate().prepare({...raw,mode:'PREFER_ON_DEVICE'},'private')).rejects.toThrow();
  });
  it('rejects consent revoked while request digest is pending', async () => {
    const gate=createConsentGate(); const p=await gate.prepare(summary,'original');
    const g=gate.approve(p.id); const pending=gate.consume(g,summary,'original');
    gate.revoke(); await expect(pending).rejects.toThrow();
  });
  it('rejects a forged hash-only approval object', async () => {
    const gate=createConsentGate(); const p=await gate.prepare(summary,'original');
    const g=gate.approve(p.id);
    await expect(gate.consume({...g},summary,'original')).rejects.toThrow();
  });
});

describe('Passport and summary', () => {
  it('separates completeness and measured consistency', () => {
    const p=buildPassport(fixture);
    expect(p.documentation.percent).toBe(50);
    expect(p.measurements.valid).toBe(1);
    expect(p.measurements.meanResistanceOhm).toBeCloseTo(219.8);
    expect(p.findings.outstanding).toBe(1);
  });
  it('does not include raw identifiers or evidence in summary', () => {
    const text=JSON.stringify(minimizePassport(buildPassport(fixture)));
    expect(text).not.toContain('PRIVATE');
    expect(text).not.toContain('E1');
    expect(text).not.toContain('F1');
  });
  it('rejects broken evidence links', () => expect(()=>buildPassport({...fixture,evidenceIds:[]})).toThrow());
  it('rejects fabricated tolerance verdict without measurement', () => expect(()=>buildPassport({...fixture,trials:[{resistanceOhm:null,consistency:'within_tolerance'}]})).toThrow());
  it('does not compare different protocol versions numerically', () => {
    const a=buildPassport(fixture), b=buildPassport({...fixture,protocolVersionId:'P1-v2'});
    expect(comparePassports(a,b).meanDeltaOhm).toBeNull();
  });
  it('reports missing data rather than zero when no checks or trials exist', () => {
    const p=buildPassport({...fixture,checks:[],trials:[]});
    expect(p.documentation.percent).toBeNull();
    expect(p.measurements.meanResistanceOhm).toBeNull();
  });
});

describe('Benchmark metrics', () => {
  it('excludes blocked and errors from confusion matrix and reports coverage', () => {
    const r=evaluateBenchmarks([
      {id:'a',expectedIssue:true,outcome:{status:'executed',detectedIssue:true,durationMs:10}},
      {id:'b',expectedIssue:false,outcome:{status:'blocked'}},
      {id:'c',expectedIssue:false,outcome:{status:'error'}},
      {id:'d',expectedIssue:false,outcome:{status:'executed',detectedIssue:true,durationMs:20}},
    ]);
    expect(r.executionCoverage).toBe(0.5);
    expect(r.precision).toBe(0.5);
    expect(r.recall).toBe(1);
    expect(r.medianLatencyMs).toBe(15);
  });
  it('returns null for undefined metrics', () => expect(evaluateBenchmarks([]).accuracy).toBeNull());
  it('rejects duplicate benchmark cases', () => {
    const row={id:'a',expectedIssue:false,outcome:{status:'blocked'} as const};
    expect(()=>evaluateBenchmarks([row,row])).toThrow();
  });
  it('reports extraction evaluation coverage independently', () => expect(extractionAccuracy(['correct','unexecuted'])).toEqual({total:2,evaluated:1,correct:1,accuracy:1,coverage:0.5}));
  it('excludes nonapplicable findings from traceability denominator', () => expect(traceabilityRatio([{applicable:true,validRelevantReference:true},{applicable:false,validRelevantReference:false}]).ratio).toBe(1));
});

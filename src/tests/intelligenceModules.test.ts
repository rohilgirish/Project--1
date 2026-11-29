import { describe, expect, it } from 'vitest';
import { InstrumentExtractionSchema, parseModelJson, parseProtocolDraft, buildProtocolExtractionPrompt,
  assessOhmTrial, compareInstrumentEvidence } from '../features/intelligence';
import type { InstrumentExtraction } from '../features/intelligence';

const clear: InstrumentExtraction = {
  instrumentType: 'digital_multimeter', visibleReading: 219.8, visibleUnit: 'Ω',
  instrumentSettings: null, readability: 'clear', uncertaintyNotes: [],
};
const source = 'Use a 220 ohm resistor. Record 3 trials.';
const draft = {
  title: 'Ohm law', description: '', steps: [{ text: 'Record 3 trials', kind: 'trials', sourceQuote: 'Record 3 trials.' }],
  requiredTrials: { value: 3, sourceQuote: 'Record 3 trials.' },
  nominalResistanceOhm: { value: 220, sourceQuote: '220 ohm resistor' },
  tolerancePercent: null, unresolved: ['Tolerance unspecified'],
};

describe('AI semantic contracts (synthetic fixtures, not live inference)', () => {
  it('accepts a clear instrument reading', () => expect(parseModelJson(InstrumentExtractionSchema, JSON.stringify(clear)).ok).toBe(true));
  it('rejects invented obscured digits', () => expect(InstrumentExtractionSchema.safeParse({ ...clear, readability: 'partially_obscured' }).success).toBe(false));
  it('accepts explicitly unreadable evidence', () => expect(InstrumentExtractionSchema.safeParse({ ...clear, visibleReading: null, visibleUnit: null, readability: 'unreadable' }).success).toBe(true));
  it('rejects unknown output keys', () => expect(InstrumentExtractionSchema.safeParse({ ...clear, approved: true }).success).toBe(false));
  it('rejects invalid JSON', () => expect(parseModelJson(InstrumentExtractionSchema, 'not JSON').ok).toBe(false));
  it('accepts verbatim source quotes and an unresolved tolerance', () => expect(parseProtocolDraft(JSON.stringify(draft), source).ok).toBe(true));
  it('rejects fabricated source quotations', () => expect(parseProtocolDraft(JSON.stringify(draft), 'Other document').ok).toBe(false));
  it('rejects invalid numeric tolerance', () => expect(parseProtocolDraft(JSON.stringify({ ...draft, tolerancePercent: { value: -5, sourceQuote: '220' } }), source).ok).toBe(false));
  it('rejects blank protocol input', () => expect(() => buildProtocolExtractionPrompt('  ')).toThrow());
});

describe('Deterministic trial consistency (not documentation completeness)', () => {
  it('computes 219.78 ohms for 2 V and 9.1 mA', () => {
    const result = assessOhmTrial('2', '9.1', 220, 5);
    expect(result.status).toBe('within_tolerance');
    if (result.status === 'within_tolerance') expect(result.resistanceOhm).toBeCloseTo(219.78, 2);
  });
  it('flags a 10x resistance mismatch', () => expect(assessOhmTrial(5, 2.27, 220, 5).status).toBe('outside_tolerance'));
  it('rejects whitespace', () => expect(assessOhmTrial('  ', '5', 220, 5).status).toBe('incomplete'));
  it('rejects zero current and nondecimal input', () => {
    expect(assessOhmTrial(2, 0, 220, 5).status).toBe('invalid');
    expect(assessOhmTrial('0x10', 5, 220, 5).status).toBe('invalid');
  });
  it('does not invent a tolerance', () => expect(assessOhmTrial(2, 9.1, 220, null).status).toBe('review_required'));
  it('accepts exact configured boundary', () => expect(assessOhmTrial(2.31, 10, 220, 5).status).toBe('within_tolerance'));
  it('does not classify opposite polarity as an ordinary deviation', () => expect(assessOhmTrial(2, -9.1, 220, 5).status).toBe('review_required'));
});

describe('Evidence comparison (same-observation binding required)', () => {
  const base = { evidence: clear, recorded: { value: 0.220, unit: 'kΩ' as const }, sameObservation: true,
    relativeTolerancePercent: 1, absoluteToleranceInBaseUnit: 0 };
  it('normalizes kΩ to Ω', () => expect(compareInstrumentEvidence(base).status).toBe('consistent'));
  it('flags a conflicting value', () => expect(compareInstrumentEvidence({ ...base, recorded: { value: 180, unit: 'Ω' } }).status).toBe('discrepancy'));
  it('rejects incompatible units', () => expect(compareInstrumentEvidence({ ...base, recorded: { value: 220, unit: 'mA' } }).status).toBe('review_required'));
  it('requires an explicit matching observation', () => expect(compareInstrumentEvidence({ ...base, sameObservation: false }).status).toBe('review_required'));
  it('does not compare unreadable evidence', () => expect(compareInstrumentEvidence({ ...base, evidence: { ...clear, visibleReading: null, visibleUnit: null, readability: 'unreadable' } }).status).toBe('review_required'));
  it('handles zero reference using an explicit absolute tolerance', () => expect(compareInstrumentEvidence({ ...base,
    recorded: { value: 0, unit: 'Ω' }, evidence: { ...clear, visibleReading: 0.1 }, absoluteToleranceInBaseUnit: 0.2 }).status).toBe('consistent'));
});

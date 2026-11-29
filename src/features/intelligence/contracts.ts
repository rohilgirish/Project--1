import { z } from 'zod';

const nonBlank = z.string().trim().min(1);
const quote = z.string().min(1).refine(s => s.trim().length > 0);
const finite = z.number().finite();

/** Draft only. No AI response can approve or activate a protocol. */
export const ProtocolDraftSchema = z.object({
  title: nonBlank,
  description: z.string(),
  steps: z.array(z.object({
    text: nonBlank,
    kind: z.enum(['resistor', 'settings', 'trials', 'evidence', 'general']),
    sourceQuote: quote,
  }).strict()).min(1).max(50),
  requiredTrials: z.object({ value: z.number().int().positive().max(1000), sourceQuote: quote }).strict().nullable(),
  nominalResistanceOhm: z.object({ value: finite.positive(), sourceQuote: quote }).strict().nullable(),
  tolerancePercent: z.object({ value: finite.min(0).max(100), sourceQuote: quote }).strict().nullable(),
  unresolved: z.array(nonBlank).max(50),
}).strict();
export type ProtocolDraft = z.infer<typeof ProtocolDraftSchema>;

export const MeasurementUnitSchema = z.enum(['V','mV','uV','A','mA','uA','Ω','kΩ','MΩ','Hz','kHz']);
export type MeasurementUnit = z.infer<typeof MeasurementUnitSchema>;

/** Compatible with the Phase 1 instrument contract, with stricter cross-field checks. */
export const InstrumentExtractionSchema = z.object({
  instrumentType: z.enum(['digital_multimeter','analog_multimeter','benchtop_multimeter','dc_power_supply','oscilloscope','unknown']),
  visibleReading: finite.nullable(),
  visibleUnit: z.union([MeasurementUnitSchema, z.literal('unknown')]).nullable(),
  instrumentSettings: nonBlank.nullable(),
  readability: z.enum(['clear','partially_obscured','unreadable']),
  uncertaintyNotes: z.array(nonBlank).max(20),
}).strict().superRefine((value, ctx) => {
  if (value.readability !== 'clear' && value.visibleReading !== null) {
    ctx.addIssue({code: z.ZodIssueCode.custom, path: ['visibleReading'], message: 'Obscured digits must remain null.'});
  }
  if (value.readability === 'clear' && value.visibleReading === null) {
    ctx.addIssue({code: z.ZodIssueCode.custom, path: ['visibleReading'], message: 'A clear display requires a visible numeric reading.'});
  }
  if (value.readability === 'unreadable' && value.visibleUnit !== null) {
    ctx.addIssue({code: z.ZodIssueCode.custom, path: ['visibleUnit'], message: 'Unreadable display must not claim a visible unit.'});
  }
});
export type InstrumentExtraction = z.infer<typeof InstrumentExtractionSchema>;

export type ParseResult<T> = { ok: true; value: T } | { ok: false; error: string };

/** Accept only JSON, optionally enclosed in one complete Markdown JSON fence. */
export function parseModelJson<T>(schema: z.ZodType<T>, raw: string): ParseResult<T> {
  if (raw.length > 100_000) return { ok: false, error: 'Model output exceeds limit.' };
  const trimmed = raw.trim();
  const fence = /^\x60\x60\x60(?:json)?\s*\n([\s\S]*?)\n\x60\x60\x60$/i.exec(trimmed);
  try {
    const parsed: unknown = JSON.parse(fence ? fence[1] : trimmed);
    const checked = schema.safeParse(parsed);
    return checked.success
      ? { ok: true, value: checked.data }
      : { ok: false, error: checked.error.issues.map(i => i.path.join('.') + ': ' + i.message).join('; ') };
  } catch {
    return { ok: false, error: 'Model did not return valid JSON.' };
  }
}

/** Quotes must occur in the supplied source. Exact match is necessary, not proof of correct interpretation. */
export function parseProtocolDraft(raw: string, source: string): ParseResult<ProtocolDraft> {
  const parsed = parseModelJson(ProtocolDraftSchema, raw);
  if (!parsed.ok) return parsed;
  const draft = parsed.value;
  const quotes = [
    ...draft.steps.map(s => s.sourceQuote),
    ...[draft.requiredTrials, draft.nominalResistanceOhm, draft.tolerancePercent]
      .flatMap(field => field ? [field.sourceQuote] : []),
  ];
  if (quotes.some(q => !source.includes(q))) {
    return { ok: false, error: 'One or more source quotations are not present in the original protocol.' };
  }
  return parsed;
}

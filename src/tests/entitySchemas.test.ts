import { describe, it, expect } from 'vitest';
import {
  ProtocolSchema,
  ExperimentRunSchema,
  WorkspaceStateSchema,
} from '../domain/schemas/entitySchemas';
import { createSeedWorkspace } from '../domain/models/seed';

describe('entitySchemas: Zod validation', () => {
  const seed = createSeedWorkspace();

  it('validates seed protocol P-001 successfully', () => {
    const parsed = ProtocolSchema.safeParse(seed.protocols[0]);
    expect(parsed.success).toBe(true);
  });

  it('validates seed runs LT-001 and LT-002 successfully', () => {
    const parse1 = ExperimentRunSchema.safeParse(seed.runs[0]);
    expect(parse1.success).toBe(true);

    const parse2 = ExperimentRunSchema.safeParse(seed.runs[1]);
    expect(parse2.success).toBe(true);
  });

  it('validates complete workspace seed state', () => {
    const parsed = WorkspaceStateSchema.safeParse(seed);
    expect(parsed.success).toBe(true);
  });

  it('rejects invalid protocol with negative trials count', () => {
    const invalidProto = {
      ...seed.protocols[0],
      requiredTrials: -1,
    };
    const parsed = ProtocolSchema.safeParse(invalidProto);
    expect(parsed.success).toBe(false);
  });
});

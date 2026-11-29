import { describe, it, expect } from 'vitest';
import {
  runDeterministicChecks,
  calculateCompleteness,
} from '../domain/validation/deterministicRules';
import { createSeedWorkspace } from '../domain/models/seed';

describe('deterministicRules: runDeterministicChecks', () => {
  const seed = createSeedWorkspace();
  const protocol = seed.protocols[0]; // P-001 (nominal 220, required trials: 3)

  it('correctly evaluates LT-001: 2 of 4 checks satisfied (S1 ok, S4 ok, S2 missing, S3 trials short)', () => {
    const runLT001 = seed.runs[0];
    const checks = runDeterministicChecks(runLT001, protocol);

    expect(checks).toHaveLength(4);

    const s1 = checks.find((c) => c.step === 'S1');
    const s2 = checks.find((c) => c.step === 'S2');
    const s3 = checks.find((c) => c.step === 'S3');
    const s4 = checks.find((c) => c.step === 'S4');

    expect(s1?.ok).toBe(true); // resistor is 220
    expect(s2?.ok).toBe(false); // settings are empty
    expect(s3?.ok).toBe(false); // only 2 valid pairs out of 3 required
    expect(s4?.ok).toBe(true); // E-001 attached to S4

    const comp = calculateCompleteness(checks);
    expect(comp.done).toBe(2);
    expect(comp.total).toBe(4);
    expect(comp.percent).toBe(50);
    expect(comp.unresolvedCount).toBe(2);
  });

  it('correctly evaluates LT-002: 4 of 4 checks satisfied (100% complete)', () => {
    const runLT002 = seed.runs[1];
    const checks = runDeterministicChecks(runLT002, protocol);

    expect(checks).toHaveLength(4);
    expect(checks.every((c) => c.ok)).toBe(true);

    const comp = calculateCompleteness(checks);
    expect(comp.done).toBe(4);
    expect(comp.percent).toBe(100);
    expect(comp.unresolvedCount).toBe(0);
  });
});

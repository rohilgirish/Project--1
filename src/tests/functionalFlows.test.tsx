import { describe, it, expect } from 'vitest';
import { runDeterministicChecks } from '../domain/validation/deterministicRules';
import { calculateResistance, calculateMeanResistance } from '../domain/calculations/scientificMath';
import { Protocol, ExperimentRun, EvidenceItem } from '../domain/models/types';
import { createSeedWorkspace } from '../domain/models/seed';

describe('Functional Flows, Tolerance Boundaries & Evidence Linkage', () => {
  const baseProtocol: Protocol = {
    id: 'P-001',
    title: "Ohm's Law Verification",
    discipline: 'Physics',
    version: '1.0',
    description: 'Measure V and I across resistor.',
    nominal: 220,
    tolerancePercent: 5, // ±5% tolerance
    requiredTrials: 3,
    steps: [
      { id: 'S1', text: 'Confirm resistor nominal value', kind: 'resistor' },
      { id: 'S2', text: 'Record instrument settings', kind: 'settings' },
      { id: 'S3', text: 'Record paired readings', kind: 'trials' },
      { id: 'S4', text: 'Attach supporting evidence', kind: 'evidence' },
    ],
  };

  const createMockRun = (overrides: Partial<ExperimentRun> = {}): ExperimentRun => ({
    id: 'LT-TEST',
    protocolId: 'P-001',
    protocolVersion: '1.0',
    protocolSnapshot: baseProtocol,
    title: 'Test Run',
    created: '2026-11-30T00:00:00Z',
    updated: '2026-11-30T00:00:00Z',
    status: 'Draft',
    resistor: '220',
    settings: '10V DC, 100mA DC',
    notes: 'Bench notes',
    measurements: [
      { id: 'm1', v: '2.0', i: '9.1' },
      { id: 'm2', v: '4.0', i: '18.2' },
      { id: 'm3', v: '6.0', i: '27.3' },
    ],
    evidence: [
      {
        id: 'e1',
        name: 'bench-note.txt',
        type: 'text/plain',
        text: 'Recorded bench observations.',
        step: 'S4',
        created: '2026-11-30T00:00:00Z',
      },
    ],
    findings: [],
    reviews: [],
    checks: [],
    ...overrides,
  });

  describe('Configured Tolerance Boundaries & Precision', () => {
    it('uses the protocol snapshot actual configured tolerance (e.g. 2% vs 10%)', () => {
      // 220 ohm nominal with 230 ohm measured = 4.545% error
      const strictProtocol: Protocol = { ...baseProtocol, tolerancePercent: 2 };
      const strictRun = createMockRun({ protocolSnapshot: strictProtocol, resistor: '230' });
      const strictChecks = runDeterministicChecks(strictRun, strictProtocol);
      const s1Strict = strictChecks.find((c) => c.step === 'S1');
      expect(s1Strict?.ok).toBe(false); // 4.55% exceeds 2%

      const looseProtocol: Protocol = { ...baseProtocol, tolerancePercent: 10 };
      const looseRun = createMockRun({ protocolSnapshot: looseProtocol, resistor: '230' });
      const looseChecks = runDeterministicChecks(looseRun, looseProtocol);
      const s1Loose = looseChecks.find((c) => c.step === 'S1');
      expect(s1Loose?.ok).toBe(true); // 4.55% is within 10%
    });

    it('preserves full internal precision and handles nonfinite/zero values correctly', () => {
      const normal = calculateResistance(2.0, 9.1);
      expect(normal.isValid).toBe(true);
      expect(normal.resistance).toBeCloseTo(219.78021978, 5); // Full precision
      expect(normal.displayValue).toBe('219.78'); // Rounding only on display

      // Zero current
      const zeroI = calculateResistance(2.0, 0);
      expect(zeroI.isValid).toBe(false);
      expect(zeroI.resistance).toBeNull();
      expect(zeroI.error).toContain('zero');

      // Non-finite
      const infV = calculateResistance(Infinity, 10);
      expect(infV.isValid).toBe(false);
      expect(infV.resistance).toBeNull();

      // Empty
      const empty = calculateResistance('', '10');
      expect(empty.isValid).toBe(false);
      expect(empty.displayValue).toBe('—');
    });
  });

  describe('Evidence-to-Step Linkage and Incomplete Observation Rules', () => {
    it('verifies that evidence satisfies its linked requirement, not just any step', () => {
      // Evidence linked to S1 does NOT satisfy S4 requirement
      const unlinkedEvidence: EvidenceItem = {
        id: 'e-bad',
        name: 'unlinked.txt',
        type: 'text/plain',
        text: 'General notes',
        step: 'S1', // Linked to S1 instead of S4
        created: '2026-11-30T00:00:00Z',
      };
      const run = createMockRun({ evidence: [unlinkedEvidence] });
      const checks = runDeterministicChecks(run, baseProtocol);
      const s4Check = checks.find((c) => c.step === 'S4');
      expect(s4Check?.ok).toBe(false);

      // Empty content evidence (e.g. whitespace only) does not satisfy requirement
      const emptyEvidence: EvidenceItem = {
        id: 'e-empty',
        name: 'empty.txt',
        type: 'text/plain',
        text: '   ',
        step: 'S4',
        created: '2026-11-30T00:00:00Z',
      };
      const runWithEmpty = createMockRun({ evidence: [emptyEvidence] });
      const checksEmpty = runDeterministicChecks(runWithEmpty, baseProtocol);
      expect(checksEmpty.find((c) => c.step === 'S4')?.ok).toBe(false);
    });

    it('ensures invalid or empty observations do not count as successful trials', () => {
      const runWithBlanks = createMockRun({
        measurements: [
          { id: 'm1', v: '2.0', i: '9.1' }, // valid
          { id: 'm2', v: '', i: '18.2' },   // invalid missing v
          { id: 'm3', v: '6.0', i: '0' },    // invalid zero current
        ],
      });
      const checks = runDeterministicChecks(runWithBlanks, baseProtocol);
      const s3Check = checks.find((c) => c.step === 'S3');
      expect(s3Check?.ok).toBe(false); // Only 1 valid pair, protocol requires 3
      expect(s3Check?.detail).toContain('1 of 3');
    });
  });

  describe('Workspace Seed Data & Export Integrity', () => {
    it('initializes clean seed workspace with valid demo runs LT-001 and LT-002', () => {
      const workspace = createSeedWorkspace();
      expect(workspace.runs.length).toBeGreaterThanOrEqual(2);
      expect(workspace.protocols.length).toBeGreaterThanOrEqual(1);

      const lt001 = workspace.runs.find((r) => r.id === 'LT-001');
      expect(lt001).toBeDefined();
      expect(lt001?.protocolId).toBe('P-001');

      // Export JSON test
      const json = JSON.stringify(workspace, null, 2);
      expect(json).toContain('LT-001');
      expect(json).toContain('P-001');
      const parsed = JSON.parse(json);
      expect(parsed.runs.length).toBe(workspace.runs.length);
    });

    it('compares two runs and computes resistance delta and bias accurately', () => {
      const run1 = createMockRun({
        measurements: [
          { id: 'm1', v: '2.0', i: '9.1' }, // ~219.78 ohm
        ],
      });
      const run2 = createMockRun({
        measurements: [
          { id: 'm2', v: '2.0', i: '9.0' }, // ~222.22 ohm
        ],
      });

      const mean1 = calculateMeanResistance(run1.measurements).mean!;
      const mean2 = calculateMeanResistance(run2.measurements).mean!;
      const delta = mean2 - mean1;

      expect(mean1).toBeCloseTo(219.78, 1);
      expect(mean2).toBeCloseTo(222.22, 1);
      expect(delta).toBeCloseTo(2.44, 1);
    });
  });
});

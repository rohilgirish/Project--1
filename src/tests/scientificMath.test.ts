import { describe, it, expect } from 'vitest';
import {
  calculateResistance,
  calculateNominalDelta,
  calculateMeanResistance,
} from '../domain/calculations/scientificMath';

describe('scientificMath: calculateResistance', () => {
  it('calculates resistance correctly for nominal values: V=2.00V, I=9.10mA => R=219.78 ohm', () => {
    const res = calculateResistance('2.00', '9.10');
    expect(res.isValid).toBe(true);
    expect(res.displayValue).toBe('219.78');
    expect(res.resistance).toBeCloseTo(219.78, 2);
  });

  it('calculates resistance correctly for V=4.00V, I=18.20mA => R=219.78 ohm', () => {
    const res = calculateResistance('4.00', '18.20');
    expect(res.isValid).toBe(true);
    expect(res.displayValue).toBe('219.78');
  });

  it('returns invalid and dash for empty string inputs', () => {
    const res1 = calculateResistance('', '10.0');
    expect(res1.isValid).toBe(false);
    expect(res1.displayValue).toBe('—');
    expect(res1.resistance).toBeNull();

    const res2 = calculateResistance('5.0', '');
    expect(res2.isValid).toBe(false);
    expect(res2.displayValue).toBe('—');
  });

  it('safely rejects division by zero current without crashing or returning infinity', () => {
    const res = calculateResistance('5.00', '0');
    expect(res.isValid).toBe(false);
    expect(res.displayValue).toBe('—');
    expect(res.error).toBe('Current cannot be zero');
  });

  it('safely rejects non-finite or malformed string inputs', () => {
    const res = calculateResistance('abc', '10.0');
    expect(res.isValid).toBe(false);
    expect(res.displayValue).toBe('—');
  });
});

describe('scientificMath: calculateNominalDelta', () => {
  it('calculates nominal delta and tolerance percentage accurately', () => {
    const result = calculateNominalDelta(219.78, 220.0);
    expect(result.delta).toBeCloseTo(-0.22, 2);
    expect(result.percentError).toBeCloseTo(0.1, 1);
    expect(result.withinTolerance).toBe(true);
  });

  it('flags values outside 5% nominal tolerance', () => {
    const result = calculateNominalDelta(240.0, 220.0);
    expect(result.percentError).toBeGreaterThan(5.0);
    expect(result.withinTolerance).toBe(false);
  });
});

describe('scientificMath: calculateMeanResistance', () => {
  it('computes mean resistance across valid trials and ignores empty trials', () => {
    const measurements = [
      { v: '2.00', i: '9.10' }, // 219.78
      { v: '4.00', i: '18.20' }, // 219.78
      { v: '', i: '' }, // empty
    ];
    const res = calculateMeanResistance(measurements);
    expect(res.validPairsCount).toBe(2);
    expect(res.mean).toBeCloseTo(219.78, 2);
  });
});

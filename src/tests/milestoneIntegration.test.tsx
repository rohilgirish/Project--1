import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MeasureTable } from '../components/scientific/MeasureTable';
import { FindingCard } from '../components/scientific/FindingCard';
import { Finding } from '../domain/models/types';
import { buildPassport, minimizePassport } from '../features/reports/passport';

describe('Milestone UI Integration Tests', () => {
  it('MeasureTable renders deterministic scientific consistency tags when nominalOhm is supplied', () => {
    const mockMeasurements = [
      { id: 'm1', v: '2.00', i: '9.10' }, // ~219.78 Ω => within ±5% of 220 Ω
      { id: 'm2', v: '5.00', i: '5.00' }, // 1000 Ω => outside tolerance
    ];

    render(
      <MeasureTable
        measurements={mockMeasurements}
        nominalOhm={220}
        tolerancePercent={5}
        onUpdate={vi.fn()}
        onAdd={vi.fn()}
        onRemove={vi.fn()}
      />
    );

    // Consistency header is visible
    expect(screen.getByText('Consistency')).toBeDefined();
    // Trial 1: within tolerance tag
    expect(screen.getByText('±0.1%')).toBeDefined();
    // Trial 2: outside tolerance tag
    expect(screen.getByText(/Dev 354\.5%/)).toBeDefined();
  });

  it('FindingCard renders allowed review actions for Open finding and applies review action with rationale', () => {
    const mockFinding: Finding = {
      id: 'resistor',
      step: 'S1',
      title: 'Nominal resistor documentation gap',
      detail: 'Missing nominal resistor record in observations',
      status: 'Open',
      source: 'Rule-based check',
      evidenceIds: [],
    };

    const handleApplyAction = vi.fn();

    render(
      <FindingCard
        finding={mockFinding}
        onApplyAction={handleApplyAction}
      />
    );

    // Should render allowed actions for Open: 'confirm' and 'dismiss'
    const confirmBtn = screen.getByRole('button', { name: /confirm/i });
    const dismissBtn = screen.getByRole('button', { name: /dismiss/i });
    expect(confirmBtn).toBeDefined();
    expect(dismissBtn).toBeDefined();

    // Click confirm -> opens rationale box
    fireEvent.click(confirmBtn);
    expect(screen.getByText(/Reviewer rationale for "confirm":/i)).toBeDefined();

    // Submit rationale
    const applyBtn = screen.getByRole('button', { name: /Apply confirm/i });
    fireEvent.click(applyBtn);

    expect(handleApplyAction).toHaveBeenCalledWith(
      'confirm',
      expect.stringContaining('Confirmed discrepancy')
    );
  });

  it('buildPassport and minimizePassport produce valid schema-compliant aggregates', () => {
    const passport = buildPassport({
      runId: 'LT-001',
      runRevisionId: 'LT-001:rev1',
      protocolVersionId: 'P-001:v1.0',
      createdAt: new Date().toISOString(),
      checks: [
        { id: 'c1', satisfied: true },
        { id: 'c2', satisfied: true },
      ],
      trials: [
        { resistanceOhm: 220, consistency: 'within_tolerance' },
        { resistanceOhm: 219.5, consistency: 'within_tolerance' },
      ],
      findings: [],
      evidenceIds: [],
    });

    expect(passport.schemaVersion).toBe(1);
    expect(passport.documentation.satisfied).toBe(2);
    expect(passport.documentation.percent).toBe(100);
    expect(passport.measurements.valid).toBe(2);

    const minimized = minimizePassport(passport);
    expect(minimized.documentation.satisfied).toBe(2);
    expect(minimized.measurements.valid).toBe(2);
  });
});

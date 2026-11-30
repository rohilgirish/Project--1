import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MeasureTable } from '../components/scientific/MeasureTable';
import { FindingCard } from '../components/scientific/FindingCard';
import { EvidenceCard } from '../components/evidence/EvidenceCard';
import { Finding } from '../domain/models/types';
import { buildPassport, minimizePassport } from '../features/reports/passport';
import { WorkspaceProvider } from '../state/WorkspaceContext';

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

  it('buildPassport strictly rejects dangling evidence references in findings', () => {
    expect(() =>
      buildPassport({
        runId: 'LT-001',
        runRevisionId: 'LT-001:rev1',
        protocolVersionId: 'P-001:v1.0',
        createdAt: new Date().toISOString(),
        checks: [{ id: 'c1', satisfied: true }],
        trials: [{ resistanceOhm: 220, consistency: 'within_tolerance' }],
        findings: [
          {
            id: 'f1',
            status: 'Open',
            evidenceIds: ['E-NONEXISTENT'],
          },
        ],
        evidenceIds: ['E-001'],
      })
    ).toThrow('Broken evidence reference');
  });

  it('EvidenceCard renders honest blocked status and provides independent manual comparison', () => {
    const mockItem = {
      id: 'E-001',
      name: 'multimeter.jpg',
      type: 'image/jpeg',
      dataUrl: 'data:image/jpeg;base64,dGVzdA==',
      step: 'S4',
      created: new Date().toISOString(),
    };

    render(
      <WorkspaceProvider>
        <EvidenceCard item={mockItem} />
      </WorkspaceProvider>
    );

    // Shows analyze photo button
    const analyzeBtn = screen.getByRole('button', { name: /Analyze with On-Device AI/i });
    expect(analyzeBtn).toBeDefined();

    // Open comparison
    const compareBtn = screen.getByRole('button', { name: /Compare with reading/i });
    fireEvent.click(compareBtn);

    // Switch to manual comparison
    const manualBtn = screen.getByRole('button', { name: /Manual comparison/i });
    fireEvent.click(manualBtn);

    const inputs = screen.getAllByRole('spinbutton');
    const verifyBtn = screen.getByRole('button', { name: /Verify reading agreement/i });

    // Verify blank inputs are rejected rather than treated as 0
    fireEvent.change(inputs[0], { target: { value: '' } });
    fireEvent.change(inputs[1], { target: { value: '' } });
    fireEvent.click(verifyBtn);
    expect(screen.getByText(/blank inputs are not accepted/i)).toBeDefined();

    // Enter two distinct independent readings
    // First input: recorded trial
    fireEvent.change(inputs[0], { target: { value: '2.00' } });
    // Second input: manual bench reference
    fireEvent.change(inputs[1], { target: { value: '2.50' } });

    // Verify reading agreement without sameObservation checked -> review_required
    fireEvent.click(verifyBtn);
    expect(screen.getByText(/Confirm the photo refers to the same observation/i)).toBeDefined();

    // Check sameObservation
    const checkbox = screen.getByRole('checkbox');
    fireEvent.click(checkbox);
    fireEvent.click(verifyBtn);

    // Shows discrepancy because 2.00V vs 2.50V exceeds tolerance
    expect(screen.getByText(/DISCREPANCY/i)).toBeDefined();
  });
});

import { WorkspaceState, Protocol, Discipline } from './types';
import { labCases } from '../../features/labCatalog/cases';

export function generateCatalogueProtocols(): Protocol[] {
  return labCases.map((c) => ({
    id: `P-${c.id}`,
    templateId: c.id,
    title: c.title,
    discipline: c.discipline as Discipline,
    version: '1.0',
    description: c.note,
    steps: [
      { id: 'S1', text: `Document governing equation (${c.formula}) and reference target (${c.target} ${c.unit}).`, kind: 'formula', required: true },
      { id: 'S2', text: 'Document instrument range, tare settings, and environmental assumptions.', kind: 'settings', required: true },
      { id: 'S3', text: `Record 3 trial observations for: ${c.fields.join(', ')}.`, kind: 'trials', required: true },
      { id: 'S4', text: 'Attach supporting experimental observations or calibration evidence.', kind: 'evidence', required: true },
    ],
    requiredTrials: 3,
    formula: c.formula,
    target: c.target,
    tolerance: c.tolerance,
    toleranceKind: c.toleranceKind,
    unit: c.unit,
    fields: c.fields,
    assumptions: c.note,
  }));
}

export const createSeedWorkspace = (): WorkspaceState => {
  const catalogueProtocols = generateCatalogueProtocols();

  const legacyOhmProtocol: Protocol = {
    id: 'P-001',
    templateId: 'LAB-014', // Ohm's law benchmark equivalent
    title: 'Verification of Ohm’s law',
    discipline: 'Physics',
    version: '1.0',
    description:
      'Record paired voltage and current observations for a nominal 220 Ω resistor. This is a sample documentation protocol, not an instruction for live electrical work.',
    steps: [
      { id: 'S1', text: 'Record the nominal resistor value (220 Ω).', kind: 'resistor', required: true },
      { id: 'S2', text: 'Document instrument range and configuration.', kind: 'settings', required: true },
      { id: 'S3', text: 'Record three paired voltage/current observations.', kind: 'trials', required: true },
      { id: 'S4', text: 'Attach supporting experimental observations or evidence.', kind: 'evidence', required: true },
    ],
    requiredTrials: 3,
    nominal: 220,
    tolerancePercent: 5,
    formula: 'R = V / I',
    target: 220,
    tolerance: 5,
    toleranceKind: 'percent',
    unit: 'Ω',
    fields: ['Voltage (V)', 'Current (mA)'],
    assumptions: 'Room temperature steady-state DC resistance measurement.',
  };

  return {
    protocols: [legacyOhmProtocol, ...catalogueProtocols],
    runs: [
      {
        id: 'LT-001',
        protocolId: 'P-001',
        protocolVersion: '1.0',
        title: 'Verification of Ohm’s law',
        created: '2026-11-29T10:00:00.000Z',
        updated: '2026-11-29T10:10:00.000Z',
        status: 'Draft',
        resistor: '220',
        settings: '',
        notes: 'Bench record: first two measurements recorded. Third reading not yet documented.',
        measurements: [
          { id: 'm1', v: '2.00', i: '9.10' },
          { id: 'm2', v: '4.00', i: '18.20' },
          { id: 'm3', v: '', i: '' },
        ],
        evidence: [
          {
            id: 'E-001',
            name: 'Bench observation note',
            type: 'text/plain',
            text: 'Nominal resistor: 220 Ω. Two paired measurements recorded in notebook.',
            step: 'S4',
            created: '2026-11-29T10:10:00.000Z',
            runId: 'LT-001',
          },
        ],
        findings: [],
        reviews: [],
        checks: [],
        templateId: 'LAB-014',
        discipline: 'Electronics & Electrical Engineering',
        formula: 'R = V / I',
        unit: 'Ω',
        target: 220,
        tolerance: 5,
        toleranceKind: 'percent',
        fields: ['Voltage (V)', 'Current (mA)'],
        trials: [
          ['2.00', '9.10'],
          ['4.00', '18.20'],
          ['', ''],
        ],
      },
      {
        id: 'LT-002',
        protocolId: 'P-001',
        protocolVersion: '1.0',
        title: 'Ohm’s law — reference run',
        created: '2026-11-28T10:00:00.000Z',
        updated: '2026-11-28T10:10:00.000Z',
        status: 'Draft',
        resistor: '220',
        settings: 'DC voltage and current ranges recorded in sample notebook.',
        notes: 'Synthetic reference run; all three trial pairs documented.',
        measurements: [
          { id: 'r1', v: '2.0', i: '9.0' },
          { id: 'r2', v: '4.0', i: '18.2' },
          { id: 'r3', v: '5.0', i: '22.8' },
        ],
        evidence: [
          {
            id: 'E-002',
            name: 'Reference observation note',
            type: 'text/plain',
            text: 'Synthetic reference record.',
            step: 'S4',
            created: '2026-11-28T10:10:00.000Z',
            runId: 'LT-002',
          },
        ],
        findings: [],
        reviews: [],
        checks: [],
        templateId: 'LAB-014',
        discipline: 'Electronics & Electrical Engineering',
        formula: 'R = V / I',
        unit: 'Ω',
        target: 220,
        tolerance: 5,
        toleranceKind: 'percent',
        fields: ['Voltage (V)', 'Current (mA)'],
        trials: [
          ['2.0', '9.0'],
          ['4.0', '18.2'],
          ['5.0', '22.8'],
        ],
      },
    ],
    logs: [],
    cloudPrivacyConsent: false,
  };
};

import { act } from 'react';
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { WorkspaceProvider, useWorkspace } from '../state/WorkspaceContext';
import { CaseWorkspace } from '../pages/LabCatalogPage';
import { labCases } from '../features/labCatalog/cases';
import { compareScientificRuns } from '../domain/calculations/scientificComparison';
import { MigrationService } from '../services/persistence/migrationService';
import { LabTraceDatabase } from '../services/persistence/database';
import type { ExperimentRun } from '../domain/models/types';

describe('Component Interaction & Release Regression Test Suite', () => {
  let testDb: LabTraceDatabase;

  beforeEach(() => {
    localStorage.clear();
    testDb = new LabTraceDatabase(`CompRegDb_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`);
  });

  afterEach(async () => {
    await testDb.delete();
    localStorage.clear();
  });

  describe('1 & 2: New Run Creation, Evidence Isolation & State Separation', () => {
    it('creates Run A and Run B independently on LAB-045 without overwriting', async () => {
      const lab045 = labCases.find((c) => c.id === 'LAB-045')!;
      expect(lab045).toBeDefined();

      let wsContext: ReturnType<typeof useWorkspace> | null = null;
      const Consumer = () => {
        wsContext = useWorkspace();
        return null;
      };

      render(
        <MemoryRouter initialEntries={['/experiments/LAB-045']}>
          <WorkspaceProvider>
            <Consumer />
            <CaseWorkspace c={lab045} />
          </WorkspaceProvider>
        </MemoryRouter>
      );

      // Wait for workspace hydration
      await waitFor(() => {
        expect(wsContext?.isLoading).toBe(false);
      });

      // 1. Initial state: No run linked yet (or initial draft state)
      expect(screen.getByText(/Local Draft/i)).toBeDefined();
      const saveBtn = screen.getByRole('button', { name: /Save to Workspace Run/i });
      expect(saveBtn).toBeDefined();

      // Click Save to Workspace Run -> Creates Run A
      fireEvent.click(saveBtn);

      await waitFor(() => {
        const runs = wsContext!.getRunsByTemplateId('LAB-045');
        expect(runs.length).toBeGreaterThanOrEqual(1);
      });

      const runA = wsContext!.getRunsByTemplateId('LAB-045')[0];
      expect(runA).toBeDefined();
      const runAId = runA.id;

      // Enter distinctive observations for Run A
      await act(async () => {
        wsContext!.updateCaseRun(runAId, 'LAB-045', {
          trials: [
            ['0.10', '10.0', '0.20', '5.0'],
            ['0.10', '10.0', '0.20', '5.0'],
            ['0.10', '10.0', '0.20', '5.0'],
          ],
          notes: 'Distinctive observations for Run A',
        }, {
          mimeType: 'image/png',
          data: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
          name: 'thermal-sensor-runA.png',
        });
      });

      // Verify Run A has distinctive note and evidence
      await waitFor(() => {
        const updatedRunA = wsContext!.getRun(runAId)!;
        expect(updatedRunA.notes).toBe('Distinctive observations for Run A');
        expect(updatedRunA.evidence).toHaveLength(1);
        expect(updatedRunA.evidence[0].name).toBe('thermal-sensor-runA.png');
      });

      // 2. Click "+ New Run" to create Run B
      const newRunBtn = screen.getByRole('button', { name: /\+ New Run/i });
      expect(newRunBtn).toBeDefined();
      await act(async () => {
        fireEvent.click(newRunBtn);
      });

      await waitFor(() => {
        const runs = wsContext!.getRunsByTemplateId('LAB-045');
        expect(runs.length).toBeGreaterThanOrEqual(2);
      });

      const runsAfterB = wsContext!.getRunsByTemplateId('LAB-045');
      const runB = runsAfterB.find((r) => r.id !== runAId)!;
      expect(runB).toBeDefined();
      const runBId = runB.id;
      expect(runBId).not.toBe(runAId);

      // Enter different observations and evidence for Run B
      await act(async () => {
        wsContext!.updateCaseRun(runBId, 'LAB-045', {
          trials: [
            ['0.15', '12.0', '0.25', '6.0'],
            ['0.15', '12.0', '0.25', '6.0'],
            ['0.15', '12.0', '0.25', '6.0'],
          ],
          notes: 'Distinctive observations for Run B',
        }, {
          mimeType: 'image/png',
          data: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8/5+hHgAHggJ/PchI7wAAAABJRU5ErkJggg==',
          name: 'flowmeter-runB.png',
        });
      });

      // 3. Confirm both runs retain independent observations, evidence, and notes
      await waitFor(() => {
        const finalRunA = wsContext!.getRun(runAId)!;
        const finalRunB = wsContext!.getRun(runBId)!;

        expect(finalRunA.id).toBe(runAId);
        expect(finalRunB.id).toBe(runBId);
        expect(finalRunA.notes).toBe('Distinctive observations for Run A');
        expect(finalRunB.notes).toBe('Distinctive observations for Run B');
        expect(finalRunA.trials![0][0]).toBe('0.10');
        expect(finalRunB.trials![0][0]).toBe('0.15');
        expect(finalRunA.evidence[0].name).toBe('thermal-sensor-runA.png');
        expect(finalRunB.evidence[0].name).toBe('flowmeter-runB.png');
      });
    });
  });

  describe('3: Scientific Comparison Protocol Version Compatibility', () => {
    it('prohibits numerical comparison when identical templates have different protocol versions', () => {
      const runV1: ExperimentRun = {
        id: 'LT-045-A',
        protocolId: 'P-LAB-045',
        protocolVersion: '1.0',
        protocolSnapshot: {
          id: 'P-LAB-045',
          title: 'Heat exchanger energy imbalance',
          discipline: 'Mechanical',
          version: '1.0',
          description: '',
          steps: [],
          requiredTrials: 3,
          nominal: 0,
          tolerancePercent: 5,
          unit: 'W',
          formula: 'Q = m * c * ΔT',
        },
        title: 'Thermal Imbalance v1',
        created: '2026-11-30T10:00:00Z',
        updated: '2026-11-30T10:00:00Z',
        status: 'Draft',
        resistor: '',
        settings: '',
        notes: '',
        measurements: [],
        evidence: [],
        findings: [],
        reviews: [],
        checks: [],
        templateId: 'LAB-045',
        formula: 'Q = m * c * ΔT',
        unit: 'W',
        target: 2000,
        trials: [['0.1', '10.0', '0.2', '5.0']],
      };

      const runV2: ExperimentRun = {
        id: 'LT-045-B',
        protocolId: 'P-LAB-045',
        protocolVersion: '2.0', // upgraded protocol version!
        protocolSnapshot: {
          id: 'P-LAB-045',
          title: 'Heat exchanger energy imbalance',
          discipline: 'Mechanical',
          version: '2.0',
          description: '',
          steps: [],
          requiredTrials: 3,
          nominal: 0,
          tolerancePercent: 5,
          unit: 'W',
          formula: 'Q = m * c * ΔT',
        },
        title: 'Thermal Imbalance v2',
        created: '2026-11-30T10:00:00Z',
        updated: '2026-11-30T10:00:00Z',
        status: 'Draft',
        resistor: '',
        settings: '',
        notes: '',
        measurements: [],
        evidence: [],
        findings: [],
        reviews: [],
        checks: [],
        templateId: 'LAB-045',
        formula: 'Q = m * c * ΔT',
        unit: 'W',
        target: 2000,
        trials: [['0.1', '10.0', '0.2', '5.0']],
      };

      const comparison = compareScientificRuns(runV1, runV2);

      // Template identity is identical
      expect(comparison.sameTemplate).toBe(true);
      // But protocol versions diverge: v1.0 vs v2.0
      expect(comparison.sameProtocolVersion).toBe(false);
      // Comparison MUST BE PROHIBITED
      expect(comparison.isCompatibleQuantity).toBe(false);
      expect(comparison.incompatibilityReason).toContain('Protocol Version Baseline Mismatch');
      expect(comparison.comparativeDelta).toBeNull();
      expect(comparison.relativePercentDelta).toBeNull();
    });
  });

  describe('4: Migration Fail-Closed & Recovery on Invalid Drafts', () => {
    it('halts migration and preserves raw record under recovery key when a draft is corrupt', async () => {
      const migrationService = new MigrationService(testDb);
      await testDb.open();
      await testDb.settings.put({
        id: 'app_settings',
        schemaVersion: 1,
        cloudPrivacyConsent: false,
        updatedAt: new Date().toISOString(),
      });

      // Inject corrupt draft in localStorage
      localStorage.setItem('labtrace.training.v1.LAB-045', '{"trials": "invalid-non-array", "notes": "broken"}');

      // Migration must fail closed
      await expect(migrationService.ensureMigrated()).rejects.toThrow(/Migration halted/i);

      // Verify corrupt record is preserved under recovery key
      const preserved = localStorage.getItem('labtrace.recovery.LAB-045');
      expect(preserved).toBe('{"trials": "invalid-non-array", "notes": "broken"}');

      // Verify schemaVersion was NOT marked 2
      const settings = await testDb.settings.get('app_settings');
      expect(settings?.schemaVersion).toBe(1);
    });
  });
});

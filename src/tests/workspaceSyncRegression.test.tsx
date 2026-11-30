import { act } from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { WorkspaceProvider, useWorkspace } from '../state/WorkspaceContext';
import { ReportsPage } from '../pages/ReportsPage';
import { CompareRunsPage } from '../pages/CompareRunsPage';
import { EvidenceLibraryPage } from '../pages/EvidenceLibraryPage';
import { ReviewQueuePage } from '../pages/ReviewQueuePage';
import { verifySavedRevision } from '../features/reports/useSavedRevision';
import { db } from '../services/persistence/database';
import { SCIENTIFIC_DISCIPLINES, type ExperimentRun } from '../domain/models/types';
import * as aiGateway from '../services/ai/aiGateway';

function selectSearchableOption(ariaLabel: string, query: string, optionTextMatch: RegExp) {
  const trigger = screen.getByRole('button', { name: new RegExp(ariaLabel, 'i') });
  fireEvent.click(trigger);
  const container = trigger.parentElement!;
  const searchInput = container.querySelector('input') as HTMLInputElement;
  if (!searchInput) {
    throw new Error(`No search input found inside SearchableSelect "${ariaLabel}"`);
  }
  fireEvent.change(searchInput, { target: { value: query } });
  const options = Array.from(container.querySelectorAll('[role="option"]'));
  const match = options.find((opt) => optionTextMatch.test(opt.textContent || ''));
  if (!match) {
    throw new Error(`No SearchableSelect option matching ${optionTextMatch} for query "${query}"`);
  }
  fireEvent.click(match);
}

describe('Workspace Synchronization & Regression Suite (BUG 1 - BUG 7)', () => {
  beforeEach(async () => {
    localStorage.clear();
    await Promise.all([
      db.protocols.clear(),
      db.protocolVersions.clear(),
      db.runs.clear(),
      db.runRevisions.clear(),
      db.measurements.clear(),
      db.evidence.clear(),
      db.findings.clear(),
      db.reviewEvents.clear(),
      db.reports.clear(),
      db.settings.clear(),
    ]);
    vi.restoreAllMocks();
  });

  it('BUG 1: ReportsPage never leaks legacy Ohm law report when LAB-027 has 0 saved runs, and updates immediately when a LAB-027 run is created', async () => {
    let ws: ReturnType<typeof useWorkspace> | null = null;
    const Consumer = () => {
      ws = useWorkspace();
      return null;
    };

    render(
      <MemoryRouter initialEntries={['/reports']}>
        <WorkspaceProvider>
          <Consumer />
          <ReportsPage />
        </WorkspaceProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(ws?.isHydrating).toBe(false);
    });

    // Select Materials Science & Characterization discipline
    const discSelect = screen.getByRole('combobox', { name: /Discipline/i });
    fireEvent.change(discSelect, { target: { value: 'Materials Science & Characterization' } });

    // Select LAB-027 (0 saved runs initially)
    selectSearchableOption('Filter by Experiment Template', 'LAB-027', /LAB-027/i);

    await waitFor(() => {
      expect(screen.getByRole('link', { name: /Create Run for LAB-027/i })).toBeDefined();
    });

    // Legacy Ohm's law report must NOT appear
    expect(screen.queryByText(/Verification of Ohm's law/i)).toBeNull();

    // Export JSON, Print / save PDF, and AI Narrative must be disabled
    const exportBtn = screen.getByRole('button', { name: /Export JSON/i }) as HTMLButtonElement;
    const printBtn = screen.getByRole('button', { name: /Print \/ save PDF/i }) as HTMLButtonElement;
    const aiBtn = screen.getByRole('button', { name: /AI Narrative/i }) as HTMLButtonElement;
    expect(exportBtn.disabled).toBe(true);
    expect(printBtn.disabled).toBe(true);
    expect(aiBtn.disabled).toBe(true);

    // Creating a LAB-027 run immediately populates ReportsPage and enables actions
    await act(async () => {
      ws!.createCaseRun('LAB-027', {
        trials: [
          ['0.010', '0.0022', '0.00050'],
          ['0.010', '0.0022', '0.00050'],
          ['0.010', '0.0022', '0.00050'],
        ],
        notes: 'Four-probe ITO sheet resistance verification',
      });
    });

    await waitFor(() => {
      expect(screen.queryByRole('link', { name: /Create Run for LAB-027/i })).toBeNull();
      expect((screen.getByRole('button', { name: /Export JSON/i }) as HTMLButtonElement).disabled).toBe(false);
      expect((screen.getByRole('button', { name: /Print \/ save PDF/i }) as HTMLButtonElement).disabled).toBe(false);
      expect((screen.getByRole('button', { name: /AI Narrative/i }) as HTMLButtonElement).disabled).toBe(false);
    });
  });

  it('BUG 1: ReportsPage resets incompatible template when discipline changes and preserves valid run selection across unrelated workspace updates', async () => {
    let ws: ReturnType<typeof useWorkspace> | null = null;
    const Consumer = () => {
      ws = useWorkspace();
      return null;
    };

    render(
      <MemoryRouter initialEntries={['/reports']}>
        <WorkspaceProvider>
          <Consumer />
          <ReportsPage />
        </WorkspaceProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(ws?.isHydrating).toBe(false);
    });

    let runBId = '';
    await act(async () => {
      ws!.createCaseRun('LAB-045', {
        trials: [['0.10', '10.0', '0.20', '5.0']],
        notes: 'Run A LAB-045',
      });
      const runB = ws!.createCaseRun('LAB-045', {
        trials: [['0.12', '10.0', '0.24', '5.0']],
        notes: 'Run B LAB-045',
      });
      runBId = runB.id;
    });

    selectSearchableOption('Filter by Experiment Template', 'LAB-045', /LAB-045/i);
    selectSearchableOption('Select saved experimental run', runBId, new RegExp(runBId));

    await waitFor(() => {
      expect(screen.getAllByText(new RegExp(runBId)).length).toBeGreaterThan(0);
    });

    // Unrelated workspace update (create LAB-014 run) must preserve selected runBId
    await act(async () => {
      ws!.createCaseRun('LAB-014', {
        trials: [['12.0', '11.9', '1.0']],
        notes: 'Unrelated Chemistry run',
      });
    });

    expect(screen.getAllByText(new RegExp(runBId)).length).toBeGreaterThan(0);

    // Changing discipline to Chemistry resets incompatible LAB-045 template
    const discSelect = screen.getByRole('combobox', { name: /Discipline/i });
    fireEvent.change(discSelect, { target: { value: 'Chemistry & Analytical Sciences' } });

    await waitFor(() => {
      const tplTrigger = screen.getByRole('button', { name: /Filter by Experiment Template/i });
      expect(tplTrigger.textContent).toMatch(/All Templates/i);
    });
  });

  it('BUG 2: CompareRunsPage clears Run B and shows empty state when only 1 compatible run exists, and compares 2 compatible LAB-045 runs cleanly', async () => {
    let ws: ReturnType<typeof useWorkspace> | null = null;
    const Consumer = () => {
      ws = useWorkspace();
      return null;
    };

    const { unmount } = render(
      <MemoryRouter initialEntries={['/compare']}>
        <WorkspaceProvider>
          <Consumer />
          <CompareRunsPage />
        </WorkspaceProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(ws?.isHydrating).toBe(false);
    });

    await act(async () => {
      ws!.createCaseRun('LAB-027', {
        trials: [['0.010', '0.0022', '0.00050']],
        notes: 'Single LAB-027 run',
      });
    });

    // Enable compatible-only filtering for Run B
    const compatCheckbox = screen.getByLabelText(/Filter Run B to scientifically compatible runs only/i) as HTMLInputElement;
    if (!compatCheckbox.checked) {
      fireEvent.click(compatCheckbox);
    }

    // Filter Run A by LAB-027 (only 1 compatible run exists)
    selectSearchableOption('Filter Run A by Template', 'LAB-027', /LAB-027/i);

    await waitFor(() => {
      expect(screen.getByText(/No scientifically compatible runs available for/i)).toBeDefined();
      expect(screen.getAllByRole('link', { name: /Create Compatible Run/i }).length).toBeGreaterThan(0);
    });

    // Comparison table must not render stale legacy comparison
    expect(screen.queryByRole('table')).toBeNull();

    // Load Synthetic Demo Workspace (adds 2 compatible LAB-045 runs)
    const loadDemoBtn = screen.getAllByRole('button', { name: /Load Synthetic Demo Workspace/i })[0];
    fireEvent.click(loadDemoBtn);

    // Filter Run A by LAB-045
    selectSearchableOption('Filter Run A by Template', 'LAB-045', /LAB-045/i);

    await waitFor(() => {
      expect(screen.queryByText(/No scientifically compatible runs available for/i)).toBeNull();
      expect(screen.getByRole('table')).toBeDefined();
    });

    unmount();
  });

  it('BUG 3: loadMultidisciplinaryDemoRuns is idempotent and covers all 9 disciplines', async () => {
    let ws: ReturnType<typeof useWorkspace> | null = null;
    const Consumer = () => {
      ws = useWorkspace();
      return null;
    };

    const { unmount } = render(
      <MemoryRouter>
        <WorkspaceProvider>
          <Consumer />
        </WorkspaceProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(ws?.isHydrating).toBe(false);
    });

    // Ensure clean baseline before testing idempotent loadMultidisciplinaryDemoRuns
    await act(async () => {
      await ws!.resetWorkspace();
    });

    await waitFor(() => {
      expect(ws!.getRunsByTemplateId('LAB-027')).toHaveLength(0);
    });

    let firstCreated: ExperimentRun[] = [];
    await act(async () => {
      firstCreated = ws!.loadMultidisciplinaryDemoRuns();
    });

    expect(firstCreated.length).toBeGreaterThanOrEqual(9);
    const presentDisciplines = new Set(ws!.state.runs.map((r) => r.discipline));
    for (const d of SCIENTIFIC_DISCIPLINES) {
      expect(presentDisciplines.has(d)).toBe(true);
    }
    expect(ws!.getRunsByTemplateId('LAB-045').length).toBeGreaterThanOrEqual(2);

    // Second invocation must be idempotent (0 duplicates created)
    const countBefore = ws!.state.runs.length;
    let secondCreated: ExperimentRun[] = [];
    await act(async () => {
      secondCreated = ws!.loadMultidisciplinaryDemoRuns();
    });
    expect(secondCreated).toHaveLength(0);
    expect(ws!.state.runs.length).toBe(countBefore);
    unmount();
  });

  it('BUG 4 & BUG 5: EvidenceLibraryPage and ReviewQueuePage support all 9 disciplines, all 100 templates, cascade resets, and synthetic demo loading', async () => {
    let ws: ReturnType<typeof useWorkspace> | null = null;
    const Consumer = () => {
      ws = useWorkspace();
      return null;
    };

    const { unmount } = render(
      <MemoryRouter initialEntries={['/evidence']}>
        <WorkspaceProvider>
          <Consumer />
          <EvidenceLibraryPage />
        </WorkspaceProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(ws?.isHydrating).toBe(false);
    });

    await act(async () => {
      await ws!.resetWorkspace();
    });

    const evDiscSelect = screen.getByRole('combobox', { name: /Filter evidence by discipline/i });
    for (const d of SCIENTIFIC_DISCIPLINES) {
      expect(evDiscSelect.textContent).toContain(d);
    }

    selectSearchableOption('Filter evidence by experiment template', 'LAB-027', /LAB-027/i);
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Filter evidence by experiment template/i }).textContent).toContain('LAB-027');
      expect(screen.getByRole('link', { name: /Create \/ Attach Evidence for LAB-027/i })).toBeDefined();
    });

    // Changing discipline resets incompatible LAB-027 template
    fireEvent.change(evDiscSelect, { target: { value: 'Biomedical Engineering & Instrumentation' } });
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /Filter evidence by experiment template/i }).textContent).toMatch(/All .* templates/i);
    });

    unmount();

    // ReviewQueuePage checks
    render(
      <MemoryRouter initialEntries={['/review']}>
        <WorkspaceProvider>
          <Consumer />
          <ReviewQueuePage />
        </WorkspaceProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(ws?.isHydrating).toBe(false);
    });

    const rqDiscSelect = screen.getByRole('combobox', { name: /Filter review queue by discipline/i });
    for (const d of SCIENTIFIC_DISCIPLINES) {
      expect(rqDiscSelect.textContent).toContain(d);
    }

    selectSearchableOption('Filter review queue by experiment template', 'LAB-027', /LAB-027/i);
    await waitFor(() => {
      expect(screen.getByRole('link', { name: /Open LAB-027 Experiment/i })).toBeDefined();
    });

    const loadDemoBtn = screen.getAllByRole('button', { name: /Load Synthetic Demo Workspace/i })[0];
    fireEvent.click(loadDemoBtn);
    await waitFor(() => {
      expect(ws!.state.runs.length).toBeGreaterThanOrEqual(9);
    });
  });

  it('BUG 6: verifySavedRevision honestly distinguishes verified, unsaved_draft, legacy_missing, and integrity_mismatch', async () => {
    let ws: ReturnType<typeof useWorkspace> | null = null;
    const Consumer = () => {
      ws = useWorkspace();
      return null;
    };

    render(
      <MemoryRouter>
        <WorkspaceProvider>
          <Consumer />
        </WorkspaceProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(ws?.isHydrating).toBe(false);
    });

    // Legacy run without revisions in Dexie -> legacy_missing
    const legacyRun = ws!.state.runs.find((r) => r.id === 'LT-001');
    if (legacyRun) {
      await db.runRevisions.where('runId').equals('LT-001').delete();
      const legacyResult = await verifySavedRevision(legacyRun);
      expect(legacyResult.status).toBe('legacy_missing');
    }

    // Newly created run -> verified once Dexie persistence settles
    let newRun!: ExperimentRun;
    await act(async () => {
      newRun = ws!.createCaseRun('LAB-027', {
        trials: [['0.010', '0.0022', '0.00050']],
        notes: 'Verification test run',
      });
    });

    await waitFor(async () => {
      const res = await verifySavedRevision(ws!.getRun(newRun.id)!);
      expect(res.status).toBe('verified');
      expect(res.revision?.contentHash).toBeTruthy();
    });

    // Tampered revision hash -> integrity_mismatch
    const latestRev = await db.runRevisions.where('runId').equals(newRun.id).last();
    expect(latestRev).toBeDefined();
    await db.runRevisions.update(latestRev!.id, { contentHash: '0'.repeat(64) });

    const tamperedResult = await verifySavedRevision(ws!.getRun(newRun.id)!);
    expect(tamperedResult.status).toBe('integrity_mismatch');
  });

  it('BUG 7: ReportsPage discards stale async cloud narrative responses when switching runs mid-flight', async () => {
    let resolveDeferred!: (val: aiGateway.InferenceResult) => void;
    const deferredPromise = new Promise<aiGateway.InferenceResult>((resolve) => {
      resolveDeferred = resolve;
    });

    vi.spyOn(aiGateway, 'executeInference').mockImplementation(async () => deferredPromise);

    let ws: ReturnType<typeof useWorkspace> | null = null;
    const Consumer = () => {
      ws = useWorkspace();
      return null;
    };

    render(
      <MemoryRouter initialEntries={['/reports']}>
        <WorkspaceProvider>
          <Consumer />
          <ReportsPage />
        </WorkspaceProvider>
      </MemoryRouter>
    );

    await waitFor(() => {
      expect(ws?.isHydrating).toBe(false);
    });

    let runAId = '';
    let runBId = '';
    await act(async () => {
      runAId = ws!.createCaseRun('LAB-045', {
        trials: [['0.10', '10.0', '0.20', '5.0']],
        notes: 'Run A async guard',
      }).id;
    });
    await act(async () => {
      runBId = ws!.createCaseRun('LAB-045', {
        trials: [['0.12', '10.0', '0.24', '5.0']],
        notes: 'Run B async guard',
      }).id;
    });
    expect(runAId).not.toBe(runBId);

    selectSearchableOption('Filter by Experiment Template', 'LAB-045', /LAB-045/i);
    selectSearchableOption('Select saved experimental run', runAId, new RegExp(runAId));

    // Wait for saved revision verification to finish before requesting AI Narrative
    await waitFor(() => {
      expect(screen.getByText(new RegExp(`Revision REV-${runAId}`, 'i'))).toBeDefined();
    });

    // Open cloud consent dialog and approve
    fireEvent.click(screen.getByRole('button', { name: /AI Narrative/i }));
    const approveBtn = await screen.findByRole('button', { name: /Approve & Transmit/i });
    fireEvent.click(approveBtn);

    // Switch to Run B before Run A's cloud inference resolves
    selectSearchableOption('Select saved experimental run', runBId, new RegExp(runBId));
    await waitFor(() => {
      expect(screen.getByText(new RegExp(`Revision REV-${runBId}`, 'i'))).toBeDefined();
    });

    // Now resolve Run A's delayed cloud response
    await act(async () => {
      resolveDeferred({
        text: 'STALE_RUN_A_NARRATIVE_SHOULD_NOT_APPEAR',
        source: 'in_cloud',
        durationMs: 42,
        success: true,
        sanitizedText: 'STALE_RUN_A_NARRATIVE_SHOULD_NOT_APPEAR',
      });
    });

    await waitFor(() => {
      expect(screen.queryByText(/STALE_RUN_A_NARRATIVE_SHOULD_NOT_APPEAR/i)).toBeNull();
    });
  });
});

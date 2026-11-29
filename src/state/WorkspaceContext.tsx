import React, { createContext, useContext, useEffect, useState, useCallback, useMemo } from 'react';
import {
  WorkspaceState,
  ExperimentRun,
  Protocol,
  EvidenceItem,
  Finding,
  AuditLog,
} from '../domain/models/types';
import { IndexedDbAdapter } from '../services/persistence/indexedDbAdapter';
import { runDeterministicChecks } from '../domain/validation/deterministicRules';
import { createSeedWorkspace } from '../domain/models/seed';
import { initFirebaseSystem, readEnvironmentConfig, FirebaseSystemState } from '../services/firebase/firebaseClient';

export type SaveStatus = 'idle' | 'saving' | 'saved' | 'error';

interface WorkspaceContextType {
  state: WorkspaceState;
  isLoading: boolean;
  isHydrating: boolean;
  saveStatus: SaveStatus;
  saveError: string | null;
  firebase: FirebaseSystemState;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  // Run Actions
  getRun: (id: string) => ExperimentRun | undefined;
  getProtocol: (id: string) => Protocol | undefined;
  createRun: (title: string, protocolId: string) => ExperimentRun;
  updateRun: (updated: ExperimentRun) => void;
  addTrial: (runId: string) => void;
  removeTrial: (runId: string, trialId: string) => void;
  updateMeasurement: (runId: string, trialId: string, field: 'v' | 'i', value: string) => void;
  updateRunField: (runId: string, field: 'resistor' | 'settings' | 'notes', value: string) => void;
  addEvidence: (runId: string, item: { name: string; type: string; text?: string; dataUrl?: string; step: string }) => void;
  deleteEvidence: (runId: string, evidenceId: string) => void;
  runVerification: (runId: string) => void;
  toggleFindingReview: (runId: string, findingId: string, note?: string) => void;
  // Protocol Actions
  createProtocol: (proto: Omit<Protocol, 'id'>) => Protocol;
  updateProtocol: (proto: Protocol) => void;
  // Workspace Actions
  setCloudPrivacyConsent: (consent: boolean) => void;
  exportWorkspaceJson: () => Promise<string>;
  importWorkspaceJson: (jsonStr: string) => Promise<void>;
  resetWorkspace: () => Promise<void>;
}

const WorkspaceContext = createContext<WorkspaceContextType | null>(null);

const storageAdapter = new IndexedDbAdapter();

export const WorkspaceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, setState] = useState<WorkspaceState>(() => createSeedWorkspace());
  const [isLoading, setIsLoading] = useState(true);
  const [isHydrating, setIsHydrating] = useState(true);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('idle');
  const [saveError, setSaveError] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [firebase] = useState<FirebaseSystemState>(() =>
    initFirebaseSystem(readEnvironmentConfig())
  );

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  }, []);

  // Initialize workspace from IndexedDB persistence
  useEffect(() => {
    let mounted = true;
    storageAdapter.loadWorkspace()
      .then((loaded) => {
        if (!mounted) return;
        // Re-run checks for any runs loaded
        const hydratedRuns = loaded.runs.map((r) => {
          const proto = r.protocolSnapshot || loaded.protocols.find((p) => p.id === r.protocolId);
          const checks = runDeterministicChecks(r, proto);
          return {
            ...r,
            checks,
          };
        });
        setState({
          ...loaded,
          runs: hydratedRuns,
        });
        setIsLoading(false);
        setIsHydrating(false);
      })
      .catch((err) => {
        if (!mounted) return;
        console.error('Failed to load workspace from IndexedDB:', err);
        setIsLoading(false);
        setIsHydrating(false);
        setSaveStatus('error');
        setSaveError(err?.message || 'Database initialization error');
      });

    return () => {
      mounted = false;
    };
  }, []);

  // Save changes to Dexie persistence adapter
  const persist = useCallback(
    (nextState: WorkspaceState) => {
      setState(nextState);
      setSaveStatus('saving');
      setSaveError(null);

      storageAdapter
        .saveWorkspace(nextState)
        .then(() => {
          setSaveStatus('saved');
        })
        .catch((err: any) => {
          console.error('IndexedDB save failed:', err);
          setSaveStatus('error');
          const msg = err?.message || 'Database write error';
          setSaveError(msg);
          showToast(`Database write error: ${msg}`);
        });
    },
    [showToast]
  );

  const getRun = useCallback(
    (id: string) => state.runs.find((r) => r.id === id),
    [state.runs]
  );

  const getProtocol = useCallback(
    (id: string) => state.protocols.find((p) => p.id === id),
    [state.protocols]
  );

  const createRun = useCallback(
    (title: string, protocolId: string): ExperimentRun => {
      const proto = getProtocol(protocolId);
      const newId = `LT-${String(state.runs.length + 1).padStart(3, '0')}`;
      const now = new Date().toISOString();

      const newRun: ExperimentRun = {
        id: newId,
        protocolId,
        protocolVersion: proto?.version || '1.0',
        protocolSnapshot: proto,
        title: title.trim() || proto?.title || 'New Experiment',
        created: now,
        updated: now,
        status: 'Draft',
        resistor: proto ? String(proto.nominal) : '220',
        settings: '',
        notes: '',
        measurements: [
          { id: `m_${Date.now()}_1`, v: '', i: '' },
          { id: `m_${Date.now()}_2`, v: '', i: '' },
          { id: `m_${Date.now()}_3`, v: '', i: '' },
        ],
        evidence: [],
        findings: [],
        reviews: [],
        checks: [],
      };

      newRun.checks = runDeterministicChecks(newRun, proto);

      const nextRuns = [newRun, ...state.runs];
      persist({
        ...state,
        runs: nextRuns,
      });

      showToast(`Created experiment ${newId}`);
      return newRun;
    },
    [state, getProtocol, persist, showToast]
  );

  const updateRun = useCallback(
    (updated: ExperimentRun) => {
      const proto = updated.protocolSnapshot || getProtocol(updated.protocolId);
      const checks = runDeterministicChecks(updated, proto);
      const runWithChecks = { ...updated, checks, updated: new Date().toISOString() };

      const nextRuns = state.runs.map((r) => (r.id === updated.id ? runWithChecks : r));
      persist({
        ...state,
        runs: nextRuns,
      });
    },
    [state, getProtocol, persist]
  );

  const addTrial = useCallback(
    (runId: string) => {
      const run = getRun(runId);
      if (!run) return;

      const newTrial = { id: `m_${Date.now()}`, v: '', i: '' };
      const updatedRun: ExperimentRun = {
        ...run,
        measurements: [...run.measurements, newTrial],
      };
      updateRun(updatedRun);
      showToast('Added measurement trial');
    },
    [getRun, updateRun, showToast]
  );

  const removeTrial = useCallback(
    (runId: string, trialId: string) => {
      const run = getRun(runId);
      if (!run) return;

      const updatedRun: ExperimentRun = {
        ...run,
        measurements: run.measurements.filter((m) => m.id !== trialId),
      };
      updateRun(updatedRun);
      showToast('Removed trial row');
    },
    [getRun, updateRun, showToast]
  );

  const updateMeasurement = useCallback(
    (runId: string, trialId: string, field: 'v' | 'i', value: string) => {
      const run = getRun(runId);
      if (!run) return;

      // Reject whitespace-only input
      if (value.length > 0 && value.trim().length === 0) {
        return;
      }

      // Retain full float precision in string format
      const updatedMeasurements = run.measurements.map((m) =>
        m.id === trialId ? { ...m, [field]: value } : m
      );

      const updatedRun: ExperimentRun = {
        ...run,
        measurements: updatedMeasurements,
      };
      updateRun(updatedRun);
    },
    [getRun, updateRun]
  );

  const updateRunField = useCallback(
    (runId: string, field: 'resistor' | 'settings' | 'notes', value: string) => {
      const run = getRun(runId);
      if (!run) return;

      const updatedRun: ExperimentRun = {
        ...run,
        [field]: value,
      };
      updateRun(updatedRun);
    },
    [getRun, updateRun]
  );

  const addEvidence = useCallback(
    (
      runId: string,
      item: { name: string; type: string; text?: string; dataUrl?: string; step: string }
    ) => {
      const run = getRun(runId);
      if (!run) return;

      const newEvidence: EvidenceItem = {
        id: `E-${String(run.evidence.length + 1).padStart(3, '0')}`,
        name: item.name,
        type: item.type,
        text: item.text,
        dataUrl: item.dataUrl,
        step: item.step,
        created: new Date().toISOString(),
      };

      const updatedRun: ExperimentRun = {
        ...run,
        evidence: [...run.evidence, newEvidence],
      };
      updateRun(updatedRun);
      showToast(`Attached evidence: ${item.name}`);
    },
    [getRun, updateRun, showToast]
  );

  const deleteEvidence = useCallback(
    (runId: string, evidenceId: string) => {
      const run = getRun(runId);
      if (!run) return;

      const updatedRun: ExperimentRun = {
        ...run,
        evidence: run.evidence.filter((e) => e.id !== evidenceId),
      };
      updateRun(updatedRun);
      showToast('Evidence deleted');
    },
    [getRun, updateRun, showToast]
  );

  const runVerification = useCallback(
    (runId: string) => {
      const run = getRun(runId);
      if (!run) return;

      const proto = run.protocolSnapshot || getProtocol(run.protocolId);
      const checks = runDeterministicChecks(run, proto);

      const findings: Finding[] = checks
        .filter((c) => !c.ok)
        .map((c) => {
          const existing = run.findings.find((f) => f.id === c.id);
          return {
            id: c.id,
            step: c.step,
            title: c.title,
            detail: c.detail,
            status: existing?.status || 'Open',
            reviewNote: existing?.reviewNote || '',
            source: 'Rule-based check',
            evidenceIds: run.evidence.filter((e) => e.step === c.step).map((e) => e.id),
          };
        });

      const now = new Date().toISOString();
      const updatedRun: ExperimentRun = {
        ...run,
        checks,
        findings,
        status: 'Reviewed',
        updated: now,
      };

      const newLog: AuditLog = {
        id: `log_${Date.now()}`,
        date: now,
        run: run.id,
        mode: 'Local deterministic rules',
        result: `${checks.filter((x) => x.ok).length}/${checks.length} documentation checks satisfied`,
      };

      const nextRuns = state.runs.map((r) => (r.id === runId ? updatedRun : r));
      persist({
        ...state,
        runs: nextRuns,
        logs: [newLog, ...state.logs],
      });

      showToast(`Verification executed: ${checks.filter((x) => x.ok).length}/${checks.length} checks satisfied`);
    },
    [getRun, getProtocol, state, persist, showToast]
  );

  const toggleFindingReview = useCallback(
    (runId: string, findingId: string, note?: string) => {
      const run = getRun(runId);
      if (!run) return;

      const updatedFindings: Finding[] = run.findings.map((f) => {
        if (f.id === findingId) {
          const nextStatus: Finding['status'] = f.status === 'Open' ? 'Confirmed' : 'Open';
          return {
            ...f,
            status: nextStatus,
            reviewNote: note !== undefined ? note : f.reviewNote,
          };
        }
        return f;
      });

      const updatedRun: ExperimentRun = {
        ...run,
        findings: updatedFindings,
      };
      updateRun(updatedRun);
      showToast('Finding review status updated');
    },
    [getRun, updateRun, showToast]
  );

  const createProtocol = useCallback(
    (proto: Omit<Protocol, 'id'>): Protocol => {
      const newId = `P-${String(state.protocols.length + 1).padStart(3, '0')}`;
      const newProto: Protocol = {
        ...proto,
        id: newId,
      };
      persist({
        ...state,
        protocols: [...state.protocols, newProto],
      });
      showToast(`Created protocol ${newId}`);
      return newProto;
    },
    [state, persist, showToast]
  );

  const updateProtocol = useCallback(
    (proto: Protocol) => {
      const nextProtos = state.protocols.map((p) => (p.id === proto.id ? proto : p));
      persist({
        ...state,
        protocols: nextProtos,
      });
      showToast(`Updated protocol ${proto.id}`);
    },
    [state, persist, showToast]
  );

  const setCloudPrivacyConsent = useCallback(
    (consent: boolean) => {
      persist({
        ...state,
        cloudPrivacyConsent: consent,
      });
      showToast(consent ? 'Cloud privacy policy enabled' : 'Cloud privacy policy disabled');
    },
    [state, persist, showToast]
  );

  const exportWorkspaceJson = useCallback(async () => {
    return storageAdapter.exportJson();
  }, []);

  const importWorkspaceJson = useCallback(
    async (jsonStr: string) => {
      setSaveStatus('saving');
      try {
        const imported = await storageAdapter.importJson(jsonStr);
        const hydratedRuns = imported.runs.map((r) => {
          const proto = r.protocolSnapshot || imported.protocols.find((p) => p.id === r.protocolId);
          const checks = runDeterministicChecks(r, proto);
          return { ...r, checks };
        });
        setState({ ...imported, runs: hydratedRuns });
        setSaveStatus('saved');
        showToast('Workspace backup successfully restored');
      } catch (err: any) {
        setSaveStatus('error');
        setSaveError(err?.message || 'Failed to import backup JSON');
        showToast(`Import error: ${err?.message || 'Invalid format'}`);
        throw err;
      }
    },
    [showToast]
  );

  const resetWorkspace = useCallback(async () => {
    setSaveStatus('saving');
    try {
      const seed = await storageAdapter.resetWorkspace();
      const hydratedRuns = seed.runs.map((r) => {
        const proto = r.protocolSnapshot || seed.protocols.find((p) => p.id === r.protocolId);
        const checks = runDeterministicChecks(r, proto);
        return { ...r, checks };
      });
      setState({ ...seed, runs: hydratedRuns });
      setSaveStatus('saved');
      showToast('Reset sample records to default seed state');
    } catch (err: any) {
      setSaveStatus('error');
      setSaveError(err?.message || 'Reset failed');
      showToast(`Reset error: ${err?.message || 'Database error'}`);
    }
  }, [showToast]);

  const value = useMemo(
    () => ({
      state,
      isLoading,
      isHydrating,
      saveStatus,
      saveError,
      firebase,
      toastMessage,
      showToast,
      getRun,
      getProtocol,
      createRun,
      updateRun,
      addTrial,
      removeTrial,
      updateMeasurement,
      updateRunField,
      addEvidence,
      deleteEvidence,
      runVerification,
      toggleFindingReview,
      createProtocol,
      updateProtocol,
      setCloudPrivacyConsent,
      exportWorkspaceJson,
      importWorkspaceJson,
      resetWorkspace,
    }),
    [
      state,
      isLoading,
      isHydrating,
      saveStatus,
      saveError,
      firebase,
      toastMessage,
      showToast,
      getRun,
      getProtocol,
      createRun,
      updateRun,
      addTrial,
      removeTrial,
      updateMeasurement,
      updateRunField,
      addEvidence,
      deleteEvidence,
      runVerification,
      toggleFindingReview,
      createProtocol,
      updateProtocol,
      setCloudPrivacyConsent,
      exportWorkspaceJson,
      importWorkspaceJson,
      resetWorkspace,
    ]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export const useWorkspace = () => {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider');
  return ctx;
};

import React, { createContext, useContext, useEffect, useState, useCallback, useMemo, useRef } from 'react';
import {
  WorkspaceState,
  ExperimentRun,
  Protocol,
  EvidenceItem,
  Finding,
  AuditLog,
  SCIENTIFIC_DISCIPLINES,
} from '../domain/models/types';
import { IndexedDbAdapter } from '../services/persistence/indexedDbAdapter';
import { runDeterministicChecks, generateRunFindings } from '../domain/validation/deterministicRules';
import { createSeedWorkspace } from '../domain/models/seed';
import { labCases, initialTrials } from '../features/labCatalog/cases';
import { initFirebaseSystem, readEnvironmentConfig, FirebaseSystemState } from '../services/firebase/firebaseClient';
import {
  transitionReview,
  ReviewAction,
  ReviewStatus,
  ReviewFinding,
} from '../features/review/reviewEngine';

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
  getRunByTemplateId: (templateId: string) => ExperimentRun | undefined;
  getRunsByTemplateId: (templateId: string) => ExperimentRun[];
  getProtocol: (id: string) => Protocol | undefined;
  createRun: (title: string, protocolId: string, templateId?: string) => ExperimentRun;
  createCaseRun: (
    caseId: string,
    draft: { trials: string[][]; notes: string },
    image?: { mimeType: string; data: string; name: string } | null
  ) => ExperimentRun;
  updateCaseRun: (
    runId: string,
    caseId: string,
    draft: { trials: string[][]; notes: string },
    image?: { mimeType: string; data: string; name: string } | null
  ) => ExperimentRun;
  syncCaseDraft: (
    caseId: string,
    draft: { trials: string[][]; notes: string },
    image?: { mimeType: string; data: string; name: string } | null,
    targetRunId?: string
  ) => ExperimentRun;
  updateRun: (updated: ExperimentRun) => void;
  addTrial: (runId: string) => void;
  removeTrial: (runId: string, trialId: string) => void;
  updateMeasurement: (runId: string, trialId: string, field: 'v' | 'i', value: string) => void;
  updateRunField: (runId: string, field: 'resistor' | 'settings' | 'notes', value: string) => void;
  addEvidence: (
    runId: string,
    item: {
      name: string;
      type: string;
      text?: string;
      dataUrl?: string;
      step: string;
      templateId?: string;
      observationIndex?: number;
    }
  ) => void;
  deleteEvidence: (runId: string, evidenceId: string) => void;
  runVerification: (runId: string) => void;
  toggleFindingReview: (runId: string, findingId: string, note?: string) => void;
  applyReviewAction: (
    runId: string,
    findingId: string,
    action: ReviewAction,
    rationale: string,
    correctionRevisionId?: string
  ) => void;
  // Protocol Actions
  createProtocol: (proto: Omit<Protocol, 'id'>) => Protocol;
  updateProtocol: (proto: Protocol) => void;
  // Workspace Actions
  setCloudPrivacyConsent: (consent: boolean) => void;
  exportWorkspaceJson: () => Promise<string>;
  importWorkspaceJson: (jsonStr: string) => Promise<void>;
  resetWorkspace: () => Promise<void>;
  loadMultidisciplinaryDemoRuns: () => ExperimentRun[];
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

  // Serialized async write queue to eliminate concurrent write races
  const saveQueueRef = useRef<Promise<void>>(Promise.resolve());
  const saveSequence = useRef(0);
  const hydrationFailed = useRef(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    setTimeout(() => {
      setToastMessage(null);
    }, 3000);
  }, []);

  // Initialize workspace from IndexedDB persistence
  useEffect(() => {
    let mounted = true;
    storageAdapter
      .loadWorkspace()
      .then((loaded) => {
        if (!mounted) return;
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
        hydrationFailed.current = true;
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

  // Strictly serialized save pipeline preventing interleaved writes
  const persist = useCallback(
    (nextState: WorkspaceState) => {
      if (hydrationFailed.current) { showToast('Database recovery required before editing.'); return; }
      const sequence = ++saveSequence.current;
      setState(nextState);
      setSaveStatus('saving');
      setSaveError(null);

      saveQueueRef.current = saveQueueRef.current
        .then(() => storageAdapter.saveWorkspace(nextState))
        .then(() => {
          if (sequence === saveSequence.current) setSaveStatus('saved');
        })
        .catch((err: any) => {
          console.error('IndexedDB save failed:', err);
          if (sequence !== saveSequence.current) return;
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

  const getRunByTemplateId = useCallback(
    (templateId: string) =>
      state.runs.find(
        (r) =>
          r.templateId === templateId ||
          r.protocolId === `P-${templateId}`
      ),
    [state.runs]
  );

  const getRunsByTemplateId = useCallback(
    (templateId: string) =>
      state.runs.filter(
        (r) =>
          r.templateId === templateId ||
          r.protocolId === `P-${templateId}`
      ),
    [state.runs]
  );

  const getProtocol = useCallback(
    (id: string) => state.protocols.find((p) => p.id === id),
    [state.protocols]
  );

  const createRun = useCallback(
    (title: string, protocolId: string, templateId?: string): ExperimentRun => {
      if (isHydrating) {
        throw new Error('Workspace is hydrating; cannot create run.');
      }
      const proto = getProtocol(protocolId);
      const effectiveTemplateId = templateId || proto?.templateId;
      const matchedCase = effectiveTemplateId
        ? labCases.find((c) => c.id === effectiveTemplateId)
        : undefined;
      const existingNums = state.runs
        .map((r) => {
          const match = r.id.match(/\d+/);
          return match ? parseInt(match[0], 10) : 0;
        })
        .filter((n) => n > 0);
      const nextNum = existingNums.length > 0 ? Math.max(...existingNums) + 1 : state.runs.length + 1;
      const newId = `LT-${String(nextNum).padStart(3, '0')}`;
      const now = new Date().toISOString();

      const newRun: ExperimentRun = {
        id: newId,
        protocolId,
        protocolVersion: proto?.version || '1.0',
        protocolSnapshot: proto,
        title: title.trim() || matchedCase?.title || proto?.title || 'New Experiment',
        created: now,
        updated: now,
        status: 'Draft',
        resistor: proto ? String(proto.nominal) : '220',
        settings: '',
        notes: matchedCase?.note || '',
        measurements: [
          { id: `m_${Date.now()}_1`, v: '', i: '' },
          { id: `m_${Date.now()}_2`, v: '', i: '' },
          { id: `m_${Date.now()}_3`, v: '', i: '' },
        ],
        evidence: [],
        findings: [],
        reviews: [],
        checks: [],
        templateId: matchedCase?.id,
        discipline: matchedCase?.discipline || proto?.discipline,
        formula: matchedCase?.formula || proto?.formula,
        unit: matchedCase?.unit || proto?.unit,
        target: matchedCase?.target ?? proto?.target,
        tolerance: matchedCase?.tolerance ?? proto?.tolerance,
        toleranceKind: matchedCase?.toleranceKind || proto?.toleranceKind,
        fields: matchedCase?.fields || proto?.fields,
        trials: matchedCase ? initialTrials(matchedCase) : undefined,
      };

      newRun.findings = generateRunFindings(newRun);
      newRun.checks = runDeterministicChecks(newRun, proto);

      const nextRuns = [newRun, ...state.runs];
      persist({
        ...state,
        runs: nextRuns,
      });

      showToast(`Created experiment ${newId}`);
      return newRun;
    },
    [state, isHydrating, getProtocol, persist, showToast]
  );

  const createCaseRun = useCallback(
    (
      caseId: string,
      draft: { trials: string[][]; notes: string },
      image?: { mimeType: string; data: string; name: string } | null
    ): ExperimentRun => {
      const protoId = `P-${caseId}`;
      const proto = getProtocol(protoId) || getProtocol('P-001');
      const matchedCase = labCases.find((c) => c.id === caseId);

      const existingNums = state.runs
        .map((r) => {
          const match = r.id.match(/\d+/);
          return match ? parseInt(match[0], 10) : 0;
        })
        .filter((n) => n > 0);
      const nextNum = existingNums.length > 0 ? Math.max(...existingNums) + 1 : state.runs.length + 1;
      const newId = `LT-${String(nextNum).padStart(3, '0')}`;
      const now = new Date().toISOString();

      let runToCreate: ExperimentRun = {
        id: newId,
        protocolId: protoId,
        protocolVersion: proto?.version || '1.0',
        protocolSnapshot: proto,
        title: matchedCase?.title || `Experiment ${caseId}`,
        created: now,
        updated: now,
        status: 'Draft',
        resistor: proto ? String(proto.nominal) : '220',
        settings: '',
        notes: draft.notes,
        measurements: [],
        evidence: [],
        findings: [],
        reviews: [],
        checks: [],
        templateId: caseId,
        discipline: matchedCase?.discipline || proto?.discipline,
        formula: matchedCase?.formula || proto?.formula,
        unit: matchedCase?.unit || proto?.unit,
        target: matchedCase?.target ?? proto?.target,
        tolerance: matchedCase?.tolerance ?? proto?.tolerance,
        toleranceKind: matchedCase?.toleranceKind || proto?.toleranceKind,
        fields: matchedCase?.fields || proto?.fields,
        trials: draft.trials,
      };

      if (image && image.data) {
        const evId = `E-001`;
        const newEv: EvidenceItem = {
          id: evId,
          name: image.name || `${caseId}-evidence.jpg`,
          type: image.mimeType,
          dataUrl: image.data,
          step: 'S4',
          created: now,
          runId: newId,
          templateId: caseId,
        };
        runToCreate.evidence = [newEv];
      }

      runToCreate.findings = generateRunFindings(runToCreate);
      runToCreate.checks = runDeterministicChecks(runToCreate, proto);

      const nextRuns = [runToCreate, ...state.runs];
      persist({
        ...state,
        runs: nextRuns,
      });

      showToast(`Created new run ${newId} for ${caseId}`);
      return runToCreate;
    },
    [state, getProtocol, persist, showToast]
  );

  const updateCaseRun = useCallback(
    (
      runId: string,
      caseId: string,
      draft: { trials: string[][]; notes: string },
      image?: { mimeType: string; data: string; name: string } | null
    ): ExperimentRun => {
      const existingRun = state.runs.find((r) => r.id === runId);
      if (!existingRun) {
        throw new Error(`Cannot update run: Run ID "${runId}" does not exist in workspace.`);
      }

      if (existingRun.templateId && existingRun.templateId !== caseId) {
        throw new Error(
          `Template mismatch: Run "${runId}" is bound to template "${existingRun.templateId}", incompatible with "${caseId}".`
        );
      }

      const protoId = existingRun.protocolId || `P-${caseId}`;
      const proto = existingRun.protocolSnapshot || getProtocol(protoId) || getProtocol('P-001');
      const now = new Date().toISOString();

      let runToUpdate: ExperimentRun = {
        ...existingRun,
        trials: draft.trials,
        notes: draft.notes,
        updated: now,
      };

      if (image && image.data) {
        const evExists = runToUpdate.evidence.some(
          (e) => e.dataUrl === image.data || (image.name && e.name === image.name)
        );
        if (!evExists) {
          const evId = `E-${String(runToUpdate.evidence.length + 1).padStart(3, '0')}`;
          const newEv: EvidenceItem = {
            id: evId,
            name: image.name || `${caseId}-evidence.jpg`,
            type: image.mimeType,
            dataUrl: image.data,
            step: 'S4',
            created: now,
            runId: runToUpdate.id,
            templateId: caseId,
          };
          runToUpdate = {
            ...runToUpdate,
            evidence: [...runToUpdate.evidence, newEv],
          };
        }
      }

      runToUpdate.findings = generateRunFindings(runToUpdate);
      runToUpdate.checks = runDeterministicChecks(runToUpdate, proto);

      const nextRuns = state.runs.map((r) => (r.id === runId ? runToUpdate : r));
      persist({
        ...state,
        runs: nextRuns,
      });

      return runToUpdate;
    },
    [state, getProtocol, persist]
  );

  const syncCaseDraft = useCallback(
    (
      caseId: string,
      draft: { trials: string[][]; notes: string },
      image?: { mimeType: string; data: string; name: string } | null,
      targetRunId?: string
    ): ExperimentRun => {
      if (targetRunId) {
        return updateCaseRun(targetRunId, caseId, draft, image);
      }
      return createCaseRun(caseId, draft, image);
    },
    [updateCaseRun, createCaseRun]
  );

  const updateRun = useCallback(
    (updated: ExperimentRun) => {
      if (isHydrating) return;
      const proto = updated.protocolSnapshot || getProtocol(updated.protocolId);
      const checks = runDeterministicChecks(updated, proto);
      const runWithChecks = { ...updated, checks, updated: new Date().toISOString() };

      const nextRuns = state.runs.map((r) => (r.id === updated.id ? runWithChecks : r));
      persist({
        ...state,
        runs: nextRuns,
      });
    },
    [state, isHydrating, getProtocol, persist]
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
      item: {
        name: string;
        type: string;
        text?: string;
        dataUrl?: string;
        step: string;
        templateId?: string;
        observationIndex?: number;
      }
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
        runId,
        templateId: item.templateId || run.templateId,
        observationIndex: item.observationIndex,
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

  // Rigorous human review state machine transitions
  const applyReviewAction = useCallback(
    (
      runId: string,
      findingId: string,
      action: ReviewAction,
      rationale: string,
      correctionRevisionId?: string
    ) => {
      const run = getRun(runId);
      if (!run) return;

      const finding = run.findings.find((f) => f.id === findingId);
      if (!finding) return;

      const existingReviews = run.reviews.filter((r) => r.findingId === findingId);
      const currentRevision = existingReviews.length;

      const rf: ReviewFinding = {
        id: finding.id,
        runId: run.id,
        status: finding.status as ReviewStatus,
        revision: currentRevision,
        evidenceIds: finding.evidenceIds,
      };

      const now = new Date().toISOString();
      const eventId = `rev_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;

      const { finding: nextFinding, event: reviewEvent } = transitionReview(
        rf,
        {
          action,
          expectedRevision: currentRevision,
          rationale,
          correctionRevisionId,
        },
        eventId,
        now
      );

      const updatedFindings = run.findings.map((f) =>
        f.id === findingId
          ? {
              ...f,
              status: nextFinding.status,
              reviewNote: rationale,
            }
          : f
      );

      const updatedRun: ExperimentRun = {
        ...run,
        findings: updatedFindings,
        reviews: [
          ...run.reviews,
          {
            id: reviewEvent.id,
            findingId: reviewEvent.findingId,
            date: reviewEvent.createdAt,
            oldStatus: reviewEvent.previousStatus,
            newStatus: reviewEvent.newStatus,
            reviewerNote: reviewEvent.rationale,
          },
        ],
      };

      updateRun(updatedRun);
      showToast(`Review updated: ${action} (${nextFinding.status})`);
    },
    [getRun, updateRun, showToast]
  );

  const toggleFindingReview = useCallback(
    (runId: string, findingId: string, note?: string) => {
      const run = getRun(runId);
      if (!run) return;
      const finding = run.findings.find((f) => f.id === findingId);
      if (!finding) return;

      const action: ReviewAction = finding.status === 'Open' ? 'confirm' : 'reopen';
      const rationale = note || (action === 'confirm' ? 'Confirmed by human reviewer' : 'Reopened for investigation');
      applyReviewAction(runId, findingId, action, rationale);
    },
    [getRun, applyReviewAction]
  );

  const createProtocol = useCallback(
    (proto: Omit<Protocol, 'id'>): Protocol => {
      const newId = `P-${String(state.protocols.length + 1).padStart(3, '0')}`;
      const newProto: Protocol = {
        ...proto,
        id: newId,
        version: proto.version || '1.0',
      };
      persist({
        ...state,
        protocols: [...state.protocols, newProto],
      });
      showToast(`Created protocol ${newId} (v${newProto.version})`);
      return newProto;
    },
    [state, persist, showToast]
  );

  // Immutable protocol versioning: increment version when modified, preserving historical versions
  const updateProtocol = useCallback(
    (proto: Protocol) => {
      const currentVersionNum = parseFloat(proto.version || '1.0');
      const nextVersion = (currentVersionNum + 0.1).toFixed(1);

      const updatedProto: Protocol = {
        ...proto,
        version: nextVersion,
      };

      const nextProtos = state.protocols.map((p) => (p.id === proto.id ? updatedProto : p));
      persist({
        ...state,
        protocols: nextProtos,
      });
      showToast(`Updated protocol ${proto.id} to version ${nextVersion}`);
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

  const loadMultidisciplinaryDemoRuns = useCallback((): ExperimentRun[] => {
    if (isHydrating) {
      throw new Error('Workspace is hydrating; cannot load demo runs.');
    }

    const existingNums = state.runs
      .map((r) => {
        const match = r.id.match(/\d+/);
        return match ? parseInt(match[0], 10) : 0;
      })
      .filter((n) => n > 0);
    let nextNum = existingNums.length > 0 ? Math.max(...existingNums) + 1 : state.runs.length + 1;
    const now = new Date().toISOString();

    const preferredCases: Record<string, string> = {
      'Physics & Optical Sciences': 'LAB-001',
      'Chemistry & Analytical Sciences': 'LAB-072',
      'Electronics & Electrical Engineering': 'LAB-014',
      'Materials Science & Characterization': 'LAB-027',
      'Biomedical Engineering & Instrumentation': 'LAB-081',
    };

    const specs: Array<{ caseId: string; titleSuffix: string; notes: string; trialsOverride?: string[][] }> = [
      {
        caseId: 'LAB-045',
        titleSuffix: 'Synthetic Demo Run A',
        notes: 'Synthetic demonstration run A (Thermal Engineering). Trial 2 includes intentional mass-flow imbalance; Trial 3 is incomplete.',
      },
      {
        caseId: 'LAB-045',
        titleSuffix: 'Synthetic Demo Run B',
        notes: 'Synthetic demonstration run B (Thermal Engineering). Balanced steady-state counter-flow readings across all three trials.',
        trialsOverride: [
          ['0.1', '10', '0.2', '5'],
          ['0.2', '8', '0.4', '4'],
          ['0.15', '12', '0.3', '6'],
        ],
      },
    ];

    for (const d of SCIENTIFIC_DISCIPLINES) {
      if (d === 'Mechanical & Thermal Engineering') continue;
      const prefId = preferredCases[d];
      const match =
        (prefId ? labCases.find((c) => c.id === prefId) : undefined) ||
        labCases.find((c) => c.discipline === d);
      if (match) {
        specs.push({
          caseId: match.id,
          titleSuffix: 'Synthetic Demo',
          notes: `Synthetic demonstration record (${d}). Illustrative training observations only.`,
        });
      }
    }

    const createdRuns: ExperimentRun[] = [];
    for (const spec of specs) {
      const c = labCases.find((item) => item.id === spec.caseId);
      if (!c) continue;
      const expectedTitle = `${c.title} (${spec.titleSuffix})`;
      // Idempotency check: skip if this synthetic demo run already exists in workspace
      const alreadyExists = state.runs.some(
        (r) => r.templateId === c.id && r.title === expectedTitle
      );
      if (alreadyExists) continue;

      const protoId = `P-${c.id}`;
      const proto = getProtocol(protoId) || getProtocol('P-001');
      const newId = `LT-${String(nextNum++).padStart(3, '0')}`;
      const trials = spec.trialsOverride || initialTrials(c);

      const newRun: ExperimentRun = {
        id: newId,
        protocolId: proto?.id || protoId,
        protocolVersion: proto?.version || '1.0',
        protocolSnapshot: proto,
        title: expectedTitle,
        created: now,
        updated: now,
        status: 'Draft',
        resistor: '',
        settings: 'Synthetic demo instrument assumptions documented.',
        notes: spec.notes,
        measurements: [],
        evidence: [
          {
            id: 'E-001',
            name: `${c.id} synthetic bench note`,
            type: 'text/plain',
            text: spec.notes,
            step: 'S4',
            created: now,
            runId: newId,
            templateId: c.id,
          },
        ],
        findings: [],
        reviews: [],
        checks: [],
        templateId: c.id,
        discipline: c.discipline,
        formula: c.formula,
        unit: c.unit,
        target: c.target,
        tolerance: c.tolerance,
        toleranceKind: c.toleranceKind,
        fields: c.fields,
        trials,
        assumptions: c.note,
      };
      newRun.findings = generateRunFindings(newRun);
      newRun.checks = runDeterministicChecks(newRun, proto);
      createdRuns.push(newRun);
    }

    if (createdRuns.length > 0) {
      persist({
        ...state,
        runs: [...createdRuns, ...state.runs],
      });
      showToast(`Added ${createdRuns.length} synthetic multidisciplinary demo runs across 9 disciplines.`);
    } else {
      showToast('Synthetic multidisciplinary demo workspace is already loaded.');
    }
    return createdRuns;
  }, [isHydrating, state, getProtocol, persist, showToast]);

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
      getRunByTemplateId,
      getRunsByTemplateId,
      getProtocol,
      createRun,
      createCaseRun,
      updateCaseRun,
      syncCaseDraft,
      updateRun,
      addTrial,
      removeTrial,
      updateMeasurement,
      updateRunField,
      addEvidence,
      deleteEvidence,
      runVerification,
      toggleFindingReview,
      applyReviewAction,
      createProtocol,
      updateProtocol,
      setCloudPrivacyConsent,
      exportWorkspaceJson,
      importWorkspaceJson,
      resetWorkspace,
      loadMultidisciplinaryDemoRuns,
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
      getRunByTemplateId,
      getRunsByTemplateId,
      getProtocol,
      createRun,
      createCaseRun,
      updateCaseRun,
      syncCaseDraft,
      updateRun,
      addTrial,
      removeTrial,
      updateMeasurement,
      updateRunField,
      addEvidence,
      deleteEvidence,
      runVerification,
      toggleFindingReview,
      applyReviewAction,
      createProtocol,
      updateProtocol,
      setCloudPrivacyConsent,
      exportWorkspaceJson,
      importWorkspaceJson,
      resetWorkspace,
      loadMultidisciplinaryDemoRuns,
    ]
  );

  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
};

export const useWorkspace = () => {
  const ctx = useContext(WorkspaceContext);
  if (!ctx) throw new Error('useWorkspace must be used within WorkspaceProvider');
  return ctx;
};

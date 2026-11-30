import React, { useState, useMemo, useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useSavedRevisionStatus } from '../features/reports/useSavedRevision';
import { Download, Printer, Sparkles, AlertTriangle, ShieldCheck, Plus } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { calculateCompleteness } from '../domain/validation/deterministicRules';
import { assessOhmTrial } from '../features/intelligence/verification';
import { buildPassport, minimizePassport, Passport } from '../features/reports/passport';
import { ReviewStatus } from '../features/review/reviewEngine';
import { buildReportNarrativePrompt } from '../features/intelligence/prompts';
import { executeInference, requestCloudConsent, ConsentPreview, serializeCloudRequest, consentGate } from '../services/ai/aiGateway';
import { AIResponse } from '../components/feedback/AIResponse';
import { Dialog } from '../components/feedback/Dialog';
import { SearchableSelect } from '../components/feedback/SearchableSelect';
import { getDisciplineFilterOptions } from '../domain/models/types';
import { labCases, evaluateCase, type LabCase } from '../features/labCatalog/cases';

export const ReportsPage: React.FC = () => {
  const { state, firebase, showToast, saveStatus, isHydrating, loadMultidisciplinaryDemoRuns } = useWorkspace();
  const initialRunId = state.runs.find((r) => !['LT-001', 'LT-002'].includes(r.id))?.id || state.runs[0]?.id || '';
  const [selectedRunId, setSelectedRunId] = useState(initialRunId);
  const [selectedDiscipline, setSelectedDiscipline] = useState('');
  const [selectedTemplateId, setSelectedTemplateId] = useState('');

  const handleDisciplineChange = (nextDisc: string) => {
    setSelectedDiscipline(nextDisc);
    if (nextDisc && selectedTemplateId) {
      const tpl = labCases.find((c) => c.id === selectedTemplateId);
      if (tpl && tpl.discipline !== nextDisc) {
        setSelectedTemplateId('');
      }
    }
  };

  const disciplineOptions = useMemo(
    () => getDisciplineFilterOptions(state.runs.map((r) => r.discipline || '').filter(Boolean)),
    [state.runs]
  );

  const filteredRuns = useMemo(() => {
    return state.runs.filter((r) => {
      const proto = r.protocolSnapshot || state.protocols.find((p) => p.id === r.protocolId);
      const disc = r.discipline || proto?.discipline || 'Physics';
      if (selectedDiscipline && disc !== selectedDiscipline) return false;
      if (selectedTemplateId && r.templateId !== selectedTemplateId) return false;
      return true;
    });
  }, [state.runs, state.protocols, selectedDiscipline, selectedTemplateId]);

  const runOptions = useMemo(() => {
    return filteredRuns.map((r) => {
      const proto = r.protocolSnapshot || state.protocols.find((p) => p.id === r.protocolId);
      const disc = r.discipline || proto?.discipline || 'Physics';
      const dateStr = r.created ? new Date(r.created).toLocaleDateString() : '';
      return {
        value: r.id,
        label: `${r.id} · ${r.title}`,
        sublabel: `${disc} · v${r.protocolVersion}${r.templateId ? ` · ${r.templateId}` : ''}${dateStr ? ` · ${dateStr}` : ''}`,
        keywords: `${r.id} ${r.title} ${disc} ${r.templateId || ''}`,
      };
    });
  }, [filteredRuns, state.protocols]);

  const templateOptions = useMemo(() => {
    const sorted = [...labCases]
      .filter((c) => !selectedDiscipline || c.discipline === selectedDiscipline)
      .sort((a, b) => a.title.localeCompare(b.title));
    return [
      { value: '', label: `All Templates (${sorted.length})`, sublabel: 'Show saved runs across all templates' },
      ...sorted.map((c) => {
        const count = state.runs.filter((r) => r.templateId === c.id).length;
        return {
          value: c.id,
          label: `${c.id} · ${c.title}`,
          sublabel: `${c.discipline} · ${count} saved ${count === 1 ? 'run' : 'runs'}`,
          keywords: `${c.id} ${c.title} ${c.discipline}`,
        };
      }),
    ];
  }, [selectedDiscipline, state.runs]);

  useEffect(() => {
    if (filteredRuns.length === 0) {
      if (selectedRunId !== '') setSelectedRunId('');
      return;
    }
    if (selectedRunId && filteredRuns.some((r) => r.id === selectedRunId)) {
      return;
    }
    setSelectedRunId(filteredRuns[0].id);
  }, [filteredRuns, selectedRunId]);

  const run = filteredRuns.find((r) => r.id === selectedRunId);
  const protocol = run ? run.protocolSnapshot || state.protocols.find((p) => p.id === run.protocolId) : undefined;
  const revisionCheck = useSavedRevisionStatus(run, isHydrating, saveStatus);
  const savedRevision = revisionCheck.revision;
  const comp = run ? calculateCompleteness(run.checks) : null;
  const gaps = run ? run.checks.filter((c) => !c.ok) : [];

  const matchedCase: LabCase | undefined = useMemo(() => {
    if (!run) return undefined;
    const cid = run.templateId || protocol?.templateId;
    return cid ? labCases.find((c) => c.id === cid) : undefined;
  }, [run, protocol]);

  // Cloud narrative state & async context isolation
  const [narrativeRecord, setNarrativeRecord] = useState<{ runId: string; revisionId: string; text: string; source: string } | null>(null);
  const cloudNarrative =
    run && savedRevision && narrativeRecord?.runId === run.id && narrativeRecord?.revisionId === savedRevision.id
      ? narrativeRecord.text
      : null;
  const activeNarrativeContextRef = useRef<{ runId: string; revisionId: string }>({
    runId: run?.id || '',
    revisionId: savedRevision?.id || '',
  });
  activeNarrativeContextRef.current = {
    runId: run?.id || '',
    revisionId: savedRevision?.id || '',
  };

  useEffect(() => {
    consentGate.revoke();
    setConsentPreview(null);
    setNarrativeError(null);
    setIsNarrativeLoading(false);
  }, [run?.id, savedRevision?.id, selectedTemplateId, selectedDiscipline]);
  const [isNarrativeLoading, setIsNarrativeLoading] = useState(false);
  const [narrativeError, setNarrativeError] = useState<string | null>(null);
  const [consentPreview, setConsentPreview] = useState<{
    preview: ConsentPreview;
    approve: () => any;
    narrativePrompt: string;
    revisionId: string;
  } | null>(null);

  // Check for dangling evidence references in findings
  const brokenEvidenceRefs = useMemo<string[]>(() => {
    if (!run) return [];
    const realIds = new Set(run.evidence.map((e) => e.id));
    const broken: string[] = [];
    run.findings.forEach((f) => {
      (f.evidenceIds || []).forEach((id) => {
        if (!realIds.has(id)) {
          broken.push(`Finding "${f.title}" references missing evidence ID "${id}"`);
        }
      });
    });
    return broken;
  }, [run]);

  const passport = useMemo<Passport | null>(() => {
    if (!run || !savedRevision || !protocol || protocol.version !== run.protocolVersion) return null;
    if (brokenEvidenceRefs.length > 0) {
      // Surface broken evidence references and block strict passport
      return null;
    }

    try {
      let trials: Array<{
        value?: number | null;
        resistanceOhm?: number | null;
        consistency: 'within_tolerance' | 'outside_tolerance' | 'review_required' | 'incomplete' | 'invalid';
      }> = [];

      if (matchedCase && run.trials && run.trials.length > 0) {
        trials = run.trials.map((t) => {
          const evalResult = evaluateCase(matchedCase, t);
          const consistency =
            evalResult.status === 'within'
              ? 'within_tolerance'
              : evalResult.status === 'outside'
              ? 'outside_tolerance'
              : evalResult.status === 'incomplete'
              ? 'incomplete'
              : 'invalid';
          return {
            value: evalResult.value !== null && Number.isFinite(evalResult.value) ? evalResult.value : null,
            consistency,
          };
        });
      } else {
        const nominal = protocol?.nominal ?? null;
        const tolerance = protocol?.tolerancePercent ?? null;
        trials = run.measurements.map((m) => {
          const check = assessOhmTrial(m.v, m.i, nominal, tolerance);
          const resistanceOhm = 'resistanceOhm' in check ? check.resistanceOhm : null;
          return {
            value: resistanceOhm,
            resistanceOhm,
            consistency: check.status,
          };
        });
      }

      const realEvidenceIds = run.evidence.map((e) => e.id);

      return buildPassport({
        runId: run.id,
        runRevisionId: savedRevision.id,
        protocolVersionId: `PV-${run.protocolId}-v${run.protocolVersion}`,
        createdAt: savedRevision.createdAt,
        checks: run.checks.map((c) => ({ id: c.id, satisfied: c.ok })),
        trials,
        findings: run.findings.map((f) => ({
          id: f.id,
          status: (f.status || 'Open') as ReviewStatus,
          evidenceIds: f.evidenceIds || [],
        })),
        evidenceIds: realEvidenceIds,
        quantityName: matchedCase?.title || run.title || (run.measurements?.length ? 'Resistance' : 'Scientific Measurement'),
        unit: matchedCase?.unit || run.unit || (run.measurements?.length ? 'Ω' : ''),
        calculationModel: matchedCase?.formula || run.formula || (run.measurements?.length ? 'R = V / I' : 'Scientific Formula'),
        referenceValue: matchedCase?.target ?? (protocol?.nominal ?? null),
        tolerance: matchedCase?.tolerance ?? (protocol?.tolerancePercent ?? null),
        toleranceKind: matchedCase?.toleranceKind || 'absolute',
      });
    } catch (err) {
      console.warn('Could not construct strict passport:', err);
      return null;
    }
  }, [run, protocol, brokenEvidenceRefs, savedRevision]);

  const handleOpenNarrativeConsent = async () => {
    if (!passport || !run || !savedRevision) {
      showToast('Strict passport must be valid before requesting cloud narrative.');
      return;
    }
    const targetRunId = run.id;
    const targetRevisionId = savedRevision.id;
    setNarrativeError(null);

    try {
      const minimized = minimizePassport(passport);
      const narrativePrompt = buildReportNarrativePrompt(JSON.stringify(minimized));
      const modelName = firebase.config.cloudModel || 'gemini-3.5-flash-lite';
      const exactRequest = serializeCloudRequest(narrativePrompt, modelName, firebase.config.projectId || '');
      const prep = await requestCloudConsent(
        { dataClass: 'minimized_summary', mode: 'ONLY_IN_CLOUD', modelName },
        exactRequest
      );

      if (
        activeNarrativeContextRef.current.runId !== targetRunId ||
        activeNarrativeContextRef.current.revisionId !== targetRevisionId
      ) {
        consentGate.revoke();
        return;
      }

      setConsentPreview({
        preview: prep.preview,
        approve: prep.approve,
        narrativePrompt,
        revisionId: targetRevisionId,
      });
    } catch (err: any) {
      if (activeNarrativeContextRef.current.runId === targetRunId) {
        setNarrativeError(`Consent preparation error: ${err?.message || err}`);
      }
    }
  };

  const handleApproveAndGenerateNarrative = async () => {
    if (!consentPreview || !run || !savedRevision || consentPreview.revisionId !== savedRevision.id) {
      setNarrativeError('Run context or revision changed. Please re-verify consent for the active experiment.');
      return;
    }
    const targetRunId = run.id;
    const targetRevisionId = savedRevision.id;
    setIsNarrativeLoading(true);
    setNarrativeError(null);

    try {
      const grant = consentPreview.approve();

      const res = await executeInference(
        firebase,
        consentPreview.narrativePrompt,
        'ONLY_IN_CLOUD',
        grant,
        'approved_sanitized_summary'
      );

      if (
        activeNarrativeContextRef.current.runId !== targetRunId ||
        activeNarrativeContextRef.current.revisionId !== targetRevisionId
      ) {
        return;
      }

      if (res.success) {
        setNarrativeRecord({
          runId: targetRunId,
          revisionId: targetRevisionId,
          text: res.sanitizedText,
          source: res.source,
        });
        showToast(res.source === 'in_cloud' ? 'Cloud documentation narrative generated.' : 'Narrative generated; inference source unverified.');
        setConsentPreview(null);
      } else {
        setNarrativeError(`Cloud generation failed: ${res.error}`);
      }
    } catch (err: any) {
      if (activeNarrativeContextRef.current.runId === targetRunId) {
        setNarrativeError(`Execution error: ${err?.message || err}`);
      }
    } finally {
      if (activeNarrativeContextRef.current.runId === targetRunId) {
        setIsNarrativeLoading(false);
      }
    }
  };

  const handleExportJson = () => {
    if (!run) return;

    let payload: any;
    if (passport) {
      const minimized = minimizePassport(passport);
      payload = {
        specVersion: '2.0',
        type: 'LabTrace_Reproducibility_Passport',
        exportedAt: new Date().toISOString(),
        passport,
        minimized,
        cloudNarrative: cloudNarrative || null,
        narrativeSource: cloudNarrative ? narrativeRecord?.source : null,
        run,
        protocol,
        completeness: comp,
      };
    } else {
      payload = {
        specVersion: '2.0',
        type: 'LabTrace_Unverified_Draft',
        exportedAt: new Date().toISOString(),
        disclaimer:
          'This report describes recorded documentation completeness. It does not certify that the experiment was performed correctly or is reproducible.',
        run,
        protocol,
        completeness: comp,
        brokenEvidenceRefs,
      };
    }

    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `passport-${run.id}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div>
      <div className="page-head no-print">
        <div className="page-head-titles">
          <div className="eyebrow">RESEARCH RECORDS</div>
          <h1>Reproducibility passports</h1>
          <p>Generate a transparent, exportable record of experimental documentation.</p>
        </div>

        <div className="btns" style={{ flexWrap: 'wrap', gap: '8px', alignItems: 'center' }}>
          <button className="btn ghost" onClick={handleOpenNarrativeConsent} disabled={!passport}>
            <Sparkles size={14} />
            <span>AI Narrative (Cloud)</span>
          </button>

          <button className="btn ghost" onClick={handleExportJson} disabled={!run}>
            <Download size={14} />
            <span>Export JSON</span>
          </button>

          <button className="btn primary" onClick={handlePrint} disabled={!run}>
            <Printer size={14} />
            <span>Print / save PDF</span>
          </button>
        </div>
      </div>

      {/* Searchable Multidisciplinary Run & Template Selectors */}
      <div
        className="section no-print"
        style={{
          padding: '14px 16px',
          marginBottom: '18px',
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
          gap: '12px',
          alignItems: 'end',
        }}
      >
        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="reports-discipline-filter">Discipline</label>
          <select
            id="reports-discipline-filter"
            value={selectedDiscipline}
            onChange={(e) => handleDisciplineChange(e.target.value)}
            style={{ fontSize: '13px' }}
          >
            <option value="">All Disciplines ({disciplineOptions.length})</option>
            {disciplineOptions.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>

        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="reports-template-select">Filter by Experiment Template (100)</label>
          <SearchableSelect
            id="reports-template-select"
            ariaLabel="Filter by Experiment Template"
            options={templateOptions}
            value={selectedTemplateId}
            onChange={setSelectedTemplateId}
            placeholder="All Templates (100)"
            searchPlaceholder="Search LAB-001..LAB-100 or name..."
            minWidth="220px"
          />
        </div>

        <div className="field" style={{ margin: 0 }}>
          <label htmlFor="reports-run-select">Saved Experimental Run ({filteredRuns.length})</label>
          <SearchableSelect
            id="reports-run-select"
            ariaLabel="Select saved experimental run"
            options={runOptions}
            value={run ? run.id : ''}
            onChange={setSelectedRunId}
            placeholder={filteredRuns.length === 0 ? 'No saved runs for filter' : 'Select a saved run...'}
            searchPlaceholder="Search run ID, title, or discipline..."
            emptyText="No saved runs match this filter."
            minWidth="260px"
          />
        </div>
      </div>

      {!run && (
        <div className="section no-print" style={{ textAlign: 'center', padding: '36px 24px', marginBottom: '18px' }}>
          <h3 style={{ marginBottom: '8px' }}>
            {selectedTemplateId
              ? `No saved runs yet for ${selectedTemplateId}`
              : 'No saved runs match the current filter'}
          </h3>
          <p className="muted" style={{ maxWidth: '560px', margin: '0 auto 18px', fontSize: '14px' }}>
            Reproducibility passports are generated from saved experimental runs. Create a run for this experiment template or load representative synthetic demonstration runs.
          </p>
          <div style={{ display: 'flex', justifyContent: 'center', gap: '10px', flexWrap: 'wrap' }}>
            <Link
              to={selectedTemplateId ? `/experiments/${selectedTemplateId}` : '/experiments'}
              className="btn primary"
              style={{ textDecoration: 'none' }}
            >
              <Plus size={14} />
              <span>{selectedTemplateId ? `Create Run for ${selectedTemplateId}` : 'Browse 100 Experiment Templates'}</span>
            </Link>
            {(selectedTemplateId || selectedDiscipline) && (
              <button
                className="btn ghost"
                onClick={() => {
                  setSelectedDiscipline('');
                  setSelectedTemplateId('');
                }}
              >
                <span>Show All Experiments</span>
              </button>
            )}
            <button
              className="btn ghost"
              onClick={() => {
                const added = loadMultidisciplinaryDemoRuns();
                if (added[0]) {
                  setSelectedTemplateId('');
                  setSelectedDiscipline('');
                  setSelectedRunId(added[0].id);
                }
              }}
            >
              <span>Load Synthetic Demo Workspace</span>
            </button>
          </div>
        </div>
      )}

      {brokenEvidenceRefs.length > 0 && (
        <div className="callout" style={{ background: 'var(--error-bg)', borderColor: 'var(--error)', marginBottom: '16px' }}>
          <div style={{ color: 'var(--error)', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '6px' }}>
            <AlertTriangle size={14} />
            <span>Integrity Failure: Dangling Evidence Reference</span>
          </div>
          <p className="small" style={{ marginTop: '4px', color: 'var(--ink)' }}>
            Strict passport generation blocked: {brokenEvidenceRefs.join('; ')}. Real evidence records must exist for every referenced ID.
          </p>
        </div>
      )}

      {run && revisionCheck.status !== 'verified' && (
        <div className="callout warn" role="status">
          <strong>
            {revisionCheck.status === 'hydrating'
              ? 'Loading revision:'
              : revisionCheck.status === 'saving'
              ? 'Saving revision:'
              : revisionCheck.status === 'legacy_missing'
              ? 'Legacy record missing saved revision:'
              : revisionCheck.status === 'integrity_mismatch'
              ? 'Revision integrity mismatch:'
              : 'Saved revision not verified:'}
          </strong>{' '}
          {revisionCheck.message}
        </div>
      )}
      {run && (
        <div className="report">
          <div className="eyebrow" style={{ color: 'var(--green)', marginBottom: '4px' }}>
            LABTRACE / EXPERIMENTAL RECORD
          </div>
          <h1>{run.title}</h1>
          <div className="report-meta">
            {run.id} · Protocol v{run.protocolVersion} · Revision {savedRevision?.id || 'not verified / draft'} ·{' '}
            {new Date(run.created).toLocaleDateString(undefined, {
              year: 'numeric',
              month: 'short',
              day: 'numeric',
            })}
          </div>

          <div className="callout warn" style={{ marginBottom: '24px' }}>
            <strong>Scientific Integrity Disclaimer:</strong> This report describes recorded documentation ({comp?.done}/{comp?.total} checks satisfied).
            It does not certify that the experiment was performed correctly or is reproducible.
          </div>

          {cloudNarrative && (
            <div className="section" style={{ background: 'var(--paper)', border: '1px solid var(--line)', padding: '16px', borderRadius: 'var(--radius)', marginBottom: '24px' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', marginBottom: '8px' }}>
                <ShieldCheck size={16} color="var(--green)" />
                <h3 style={{ margin: 0, fontSize: '13px', color: 'var(--green-dark)' }}>
                  Cloud Documentation Narrative (Consent-Gated & Sanitized)
                </h3>
              </div>
              <AIResponse text={cloudNarrative}/>
            </div>
          )}

          <div className="stats" style={{ marginBottom: '24px' }}>
            <div className="stat">
              <div className="n">{comp ? `${comp.percent}%` : '—'}</div>
              <div className="label">Documentation Coverage</div>
            </div>
            <div className="stat">
              <div className="n">
                {run.trials ? run.trials.length : run.measurements.filter((m) => m.v && m.i).length}
              </div>
              <div className="label">{run.trials ? 'Recorded Trials' : 'Paired Readings'}</div>
            </div>
            <div className="stat">
              <div className="n">{run.evidence.length}</div>
              <div className="label">Evidence Items</div>
            </div>
            <div className="stat">
              <div className="n">{gaps.length}</div>
              <div className="label">Unresolved Gaps</div>
            </div>
          </div>

          {passport && (
            <div className="section" style={{ marginBottom: '24px', padding: '12px', background: 'var(--surface)', border: '1px solid var(--line)', borderRadius: 'var(--radius)' }}>
              <h3 style={{ fontSize: '12px', textTransform: 'uppercase', color: 'var(--muted)', letterSpacing: '0.04em', marginBottom: '8px' }}>
                Strict Reproducibility Passport Aggregates
              </h3>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '12px', fontSize: '12px' }}>
                <div><strong>Valid Measurements:</strong> {passport.measurements.valid} / {passport.measurements.total}</div>
                <div><strong>Mean Result:</strong> {passport.measurements.meanResistanceOhm !== null ? `${passport.measurements.meanResistanceOhm.toFixed(2)} ${run.unit || matchedCase?.unit || 'Ω'}` : '—'}</div>
                <div><strong>Within Tolerance:</strong> {passport.measurements.withinTolerance}</div>
                <div><strong>Outside Tolerance:</strong> {passport.measurements.outsideTolerance}</div>
                <div><strong>Needs Review:</strong> {passport.measurements.needsReview}</div>
                <div><strong>Outstanding Findings:</strong> {passport.findings.outstanding} / {passport.findings.total}</div>
              </div>
            </div>
          )}

          <h2>Protocol requirements</h2>
          <div className="table-wrap" style={{ margin: '8px 0 20px' }}>
            <table>
              <thead>
                <tr>
                  <th style={{ width: '60px' }}>Step</th>
                  <th>Requirement</th>
                  <th style={{ width: '100px' }}>Status</th>
                </tr>
              </thead>
              <tbody>
                {protocol?.steps.map((s) => {
                  const check = run.checks.find((c) => c.step === s.id);
                  return (
                    <tr key={s.id}>
                      <td className="mono" style={{ fontWeight: 600 }}>
                        {s.id}
                      </td>
                      <td>{s.text}</td>
                      <td>
                        <span className={`status-dot ${check?.ok ? '' : 'dot-warn'}`} />
                        <span className="small">{check?.ok ? 'Satisfied' : 'Pending'}</span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <h2>Measurements & Calculated Results</h2>
          {matchedCase && run.trials ? (
            <div className="table-wrap" style={{ margin: '8px 0 20px' }}>
              <table>
                <thead>
                  <tr>
                    <th style={{ width: '60px' }}>Trial</th>
                    {(run.fields || matchedCase.fields).map((f) => (
                      <th key={f}>{f}</th>
                    ))}
                    <th>Result ({matchedCase.unit})</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {run.trials.map((row, idx) => {
                    const evalResult = evaluateCase(matchedCase, row);
                    return (
                      <tr key={idx}>
                        <td className="mono">{idx + 1}</td>
                        {row.map((val, cIdx) => (
                          <td key={cIdx} className="mono">
                            {val || '—'}
                          </td>
                        ))}
                        <td className="mono" style={{ fontWeight: 600 }}>
                          {evalResult.value !== null ? Number(evalResult.value.toPrecision(6)) : '—'}
                        </td>
                        <td>
                          <span className={`trial-status trial-${evalResult.status}`}>
                            {evalResult.status === 'within'
                              ? 'Within reference'
                              : evalResult.status === 'outside'
                              ? 'Discrepancy'
                              : evalResult.status === 'incomplete'
                              ? 'Incomplete'
                              : 'Invalid'}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="table-wrap" style={{ margin: '8px 0 20px' }}>
              <table>
                <thead>
                  <tr>
                    <th style={{ width: '60px' }}>Trial</th>
                    <th>Voltage (V)</th>
                    <th>Current (mA)</th>
                    <th>Calculated R (Ω)</th>
                  </tr>
                </thead>
                <tbody>
                  {run.measurements.map((m, idx) => {
                    const v = Number(m.v);
                    const i = Number(m.i);
                    const r = Number.isFinite(v) && Number.isFinite(i) && i !== 0 ? (1000 * v / i).toFixed(2) : '—';
                    return (
                      <tr key={m.id}>
                        <td className="mono">{idx + 1}</td>
                        <td className="mono">{m.v || '—'}</td>
                        <td className="mono">{m.i || '—'}</td>
                        <td className="mono" style={{ fontWeight: 600 }}>{r}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <h2>Evidence references</h2>
          {run.evidence.length === 0 ? (
            <p className="small muted">No supporting evidence attached.</p>
          ) : (
            <ul className="small" style={{ margin: '8px 0 20px 20px', lineHeight: 1.6 }}>
              {run.evidence.map((e) => (
                <li key={e.id}>
                  <strong>{e.id} ({e.step}):</strong> {e.name} — <em>{e.type}</em>
                </li>
              ))}
            </ul>
          )}

          <h2>Current documentation gaps</h2>
          {gaps.length === 0 ? (
            <p className="small muted">None. All protocol checks satisfied.</p>
          ) : (
            <ul className="small" style={{ margin: '8px 0 20px 20px', lineHeight: 1.6 }}>
              {gaps.map((g) => (
                <li key={g.id}>
                  <strong>{g.step} — {g.title}:</strong> {g.detail}
                </li>
              ))}
            </ul>
          )}

          <h2>Observation notes</h2>
          <p className="small" style={{ lineHeight: 1.6, whiteSpace: 'pre-wrap' }}>
            {run.notes || 'No bench observation notes recorded.'}
          </p>

          <h2 style={{ marginTop: '24px' }}>Review & Verification history</h2>
          {run.reviews.length === 0 ? (
            <p className="small muted">No manual review events recorded.</p>
          ) : (
            <ul className="small" style={{ margin: '8px 0 0 20px', lineHeight: 1.6 }}>
              {run.reviews.map((r) => (
                <li key={r.id}>
                  {new Date(r.date).toLocaleDateString()}: Status changed to <strong>{r.newStatus}</strong> — {r.reviewerNote}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {/* Cloud Consent Preview Dialog */}
      <Dialog
        isOpen={Boolean(consentPreview)}
        title="Explicit Cloud Consent Authorization"
        onClose={() => { consentGate.revoke(); setConsentPreview(null); }}
        footer={
          <>
            <button className="btn ghost" onClick={() => { consentGate.revoke(); setConsentPreview(null); }}>
              Reject & Cancel
            </button>
            <button
              className="btn primary"
              onClick={handleApproveAndGenerateNarrative}
              disabled={isNarrativeLoading}
            >
              {isNarrativeLoading ? 'Generating narrative...' : 'Approve & Transmit (Single-Use Grant)'}
            </button>
          </>
        }
      >
        <p className="small" style={{ marginBottom: '12px' }}>
          Review the exact minimized summary payload before granting one-use consent. No photographs, bench notes, or student identities are included.
        </p>

        {narrativeError && (
          <div className="callout" style={{ background: 'var(--error-bg)', borderColor: 'var(--error)', marginBottom: '12px' }}>
            <p className="small" style={{ color: 'var(--error)', fontWeight: 500 }}>
              {narrativeError}
            </p>
          </div>
        )}

        <div style={{ background: 'var(--paper)', padding: '10px', borderRadius: 'var(--radius)', border: '1px solid var(--line)', fontSize: '11px', fontFamily: 'monospace', maxHeight: '180px', overflowY: 'auto' }}>
          <div><strong>Intent:</strong> ONLY_IN_CLOUD / minimized_summary</div>
          <div><strong>Digest:</strong> {consentPreview?.preview.digest}</div>
          <div style={{ marginTop: '8px' }}><strong>Exact Outgoing Prompt:</strong></div>
          <pre style={{ whiteSpace: 'pre-wrap', marginTop: '4px' }}>
            {consentPreview?.preview.exactRequest}
          </pre>
        </div>
      </Dialog>
    </div>
  );
};

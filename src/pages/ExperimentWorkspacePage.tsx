import React, { useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, Paperclip, ExternalLink, Plus, Trash2 } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { Tag } from '../components/feedback/Tag';
import { MeasureTable } from '../components/scientific/MeasureTable';
import { EquipmentConditions } from '../components/scientific/EquipmentConditions';
import { FindingCard } from '../components/scientific/FindingCard';
import { EvidenceGrid } from '../components/evidence/EvidenceGrid';
import { EvidenceUploadDialog } from '../components/evidence/EvidenceUploadDialog';
import { CompletenessMeter } from '../components/feedback/CompletenessMeter';
import { calculateCompleteness } from '../domain/validation/deterministicRules';
import { labCases, evaluateCase, type LabCase } from '../features/labCatalog/cases';
import { MathFormula } from '../components/scientific/MathFormula';
import { TrialChart } from '../components/scientific/TrialChart';

type TabType = 'Protocol' | 'Observations' | 'Evidence' | 'Findings' | 'Report';

export const ExperimentWorkspacePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const {
    getRun,
    getProtocol,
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
    showToast,
  } = useWorkspace();

  const [activeTab, setActiveTab] = useState<TabType>('Observations');
  const [isEvidenceModalOpen, setIsEvidenceModalOpen] = useState(false);

  const run = getRun(id || '');
  const protocol = run ? run.protocolSnapshot || getProtocol(run.protocolId) : undefined;

  const matchedCase: LabCase | undefined = useMemo(() => {
    if (!run) return undefined;
    const cid = run.templateId || protocol?.templateId;
    return cid ? labCases.find((c) => c.id === cid) : undefined;
  }, [run, protocol]);

  const trialEvaluations = useMemo(() => {
    if (!matchedCase || !run?.trials) return [];
    return run.trials.map((row) => evaluateCase(matchedCase, row));
  }, [matchedCase, run?.trials]);

  if (!run) {
    return (
      <div className="section" style={{ textAlign: 'center', padding: '40px 20px' }}>
        <h2>Experiment run not found</h2>
        <p className="muted" style={{ margin: '10px 0 20px' }}>
          No experimental record found matching ID "{id}".
        </p>
        <Link to="/experiments" className="btn primary">
          Back to experiments
        </Link>
      </div>
    );
  }

  const completeness = calculateCompleteness(run.checks);
  const unresolvedChecks = run.checks.filter((c) => !c.ok);

  const handleUpdateTrialCell = (trialIdx: number, fieldIdx: number, val: string) => {
    if (!run || !run.trials) return;
    const nextTrials = run.trials.map((r, rIdx) =>
      rIdx === trialIdx ? r.map((c, cIdx) => (cIdx === fieldIdx ? val : c)) : r
    );
    updateRun({ ...run, trials: nextTrials });
  };

  const handleAddTrialRow = () => {
    if (!run || !run.trials) return;
    const fieldCount = run.fields?.length || matchedCase?.fields.length || 2;
    const nextRow = new Array(fieldCount).fill('');
    updateRun({ ...run, trials: [...run.trials, nextRow] });
    showToast('Added trial observation row');
  };

  const handleRemoveTrialRow = (trialIdx: number) => {
    if (!run || !run.trials || run.trials.length <= 1) return;
    const nextTrials = run.trials.filter((_, idx) => idx !== trialIdx);
    updateRun({ ...run, trials: nextTrials });
    showToast('Removed trial row');
  };

  const handleSaveObservations = () => {
    updateRun(run);
    showToast('Observations and notes saved');
  };

  const handleRunVerification = () => {
    runVerification(run.id);
  };

  const handleStepNavigation = (_stepId: string) => {
    setActiveTab('Observations');
  };

  return (
    <div>
      <div className="page-head">
        <div className="page-head-titles">
          <div className="eyebrow">
            {protocol?.discipline.toUpperCase() || 'PHYSICS'} / EXPERIMENT
          </div>
          <h1>{run.title}</h1>
          <p>
            {run.id} · Protocol v{run.protocolVersion} · <Tag variant={run.status === 'Completed' ? 'ok' : 'default'}>{run.status}</Tag>
          </p>
        </div>

        <div className="btns">
          {matchedCase && (
            <Link to={`/experiments/${matchedCase.id}`} className="btn ghost" title="Open in multidisciplinary case view">
              <span>Case view ({matchedCase.id})</span>
              <ExternalLink size={13} style={{ marginLeft: '4px' }} />
            </Link>
          )}
          <Link to="/experiments" className="btn ghost">
            All runs
          </Link>
          <button className="btn primary" onClick={handleRunVerification}>
            <CheckCircle2 size={14} />
            <span>Run verification</span>
          </button>
        </div>
      </div>

      <div className="tabs">
        {(['Protocol', 'Observations', 'Evidence', 'Findings', 'Report'] as TabType[]).map((tab) => (
          <button
            key={tab}
            className={activeTab === tab ? 'active' : ''}
            onClick={() => setActiveTab(tab)}
          >
            {tab}
          </button>
        ))}
      </div>

      <div className="workspace-grid">
        <div className="workspace-main">
          {/* TAB 1: PROTOCOL VIEW */}
          {activeTab === 'Protocol' && (
            <div className="section">
              <div className="section-head">
                <div>
                  <h2>Approved Protocol Snapshot: {protocol?.title}</h2>
                  <p className="small muted">
                    Immutable reference method bound to run {run.id}. Version {run.protocolVersion}.
                  </p>
                </div>
                <Tag variant="blue">{protocol?.id || run.protocolId}</Tag>
              </div>

              <p className="small" style={{ lineHeight: 1.6, marginBottom: '16px' }}>
                {protocol?.description}
              </p>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th style={{ width: '60px' }}>Step</th>
                      <th>Requirement Description</th>
                      <th>Target Kind</th>
                    </tr>
                  </thead>
                  <tbody>
                    {protocol?.steps.map((s) => (
                      <tr key={s.id}>
                        <td className="mono" style={{ fontWeight: 600 }}>
                          {s.id}
                        </td>
                        <td>{s.text}</td>
                        <td>
                          <Tag variant="default">{s.kind}</Tag>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="callout" style={{ marginTop: '16px' }}>
                {matchedCase || run.formula ? (
                  <div>
                    <strong>Governing Equation:</strong>{' '}
                    <span style={{ display: 'inline-block', verticalAlign: 'middle', margin: '0 6px' }}>
                      <MathFormula formula={run.formula || matchedCase?.formula || ''} />
                    </span>
                    · <strong>Reference Target:</strong> {run.target ?? matchedCase?.target}{' '}
                    {run.unit || matchedCase?.unit} (±{run.tolerance ?? matchedCase?.tolerance}
                    {(run.toleranceKind || matchedCase?.toleranceKind) === 'percent' ? '%' : ''}) ·{' '}
                    <strong>Required Trials:</strong> {protocol?.requiredTrials || 3}
                  </div>
                ) : (
                  <div>
                    <strong>Nominal Resistance:</strong> {protocol?.nominal || 220} Ω ·{' '}
                    <strong>Required Paired Readings:</strong> {protocol?.requiredTrials || 3}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 2: OBSERVATIONS VIEW */}
          {activeTab === 'Observations' && (
            <>
              {matchedCase && run.trials ? (
                <div>
                  <div className="section" style={{ padding: '20px', marginBottom: '16px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '16px' }}>
                      <div>
                        <h2 style={{ fontSize: '16px', margin: 0 }}>Experimental Trials Matrix</h2>
                        <p className="small muted" style={{ margin: '4px 0 0' }}>
                          Target: {matchedCase.target} {matchedCase.unit} (±{matchedCase.tolerance}
                          {matchedCase.toleranceKind === 'percent' ? '%' : ''})
                        </p>
                      </div>
                      <button className="btn ghost" onClick={handleAddTrialRow}>
                        <Plus size={14} />
                        <span>Add trial</span>
                      </button>
                    </div>

                    <div className="table-wrap">
                      <table className="catalog-table">
                        <thead>
                          <tr>
                            <th style={{ width: '50px' }}>Trial</th>
                            {(run.fields || matchedCase.fields).map((f) => (
                              <th key={f}>{f}</th>
                            ))}
                            <th>Result ({matchedCase.unit})</th>
                            <th>Status</th>
                            <th style={{ width: '40px' }}></th>
                          </tr>
                        </thead>
                        <tbody>
                          {run.trials.map((row, rIdx) => {
                            const evalResult = trialEvaluations[rIdx] || evaluateCase(matchedCase, row);
                            return (
                              <tr key={rIdx}>
                                <td className="mono" style={{ fontWeight: 600 }}>{rIdx + 1}</td>
                                {row.map((cell, cIdx) => (
                                  <td key={cIdx}>
                                    <input
                                      type="text"
                                      className="mono"
                                      value={cell}
                                      onChange={(e) => handleUpdateTrialCell(rIdx, cIdx, e.target.value)}
                                      placeholder="0.0"
                                      style={{ width: '100%', padding: '6px 8px', fontSize: '13px' }}
                                    />
                                  </td>
                                ))}
                                <td className="mono" style={{ fontWeight: 600 }}>
                                  {evalResult.value !== null ? Number(evalResult.value.toPrecision(6)) : '—'}
                                </td>
                                <td>
                                  <span className={`trial-status trial-${evalResult.status}`}>
                                    {evalResult.status === 'within'
                                      ? 'Within ref'
                                      : evalResult.status === 'outside'
                                      ? 'Discrepancy'
                                      : evalResult.status === 'incomplete'
                                      ? 'Incomplete'
                                      : 'Invalid'}
                                  </span>
                                </td>
                                <td>
                                  {run.trials && run.trials.length > 1 && (
                                    <button
                                      className="btn ghost"
                                      onClick={() => handleRemoveTrialRow(rIdx)}
                                      style={{ padding: '4px 6px', color: 'var(--muted)' }}
                                      title="Remove trial"
                                    >
                                      <Trash2 size={13} />
                                    </button>
                                  )}
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>

                    <div style={{ marginTop: '16px' }}>
                      <TrialChart labCase={matchedCase} results={trialEvaluations} />
                    </div>
                  </div>

                  <div className="section" style={{ padding: '20px' }}>
                    <h3 style={{ fontSize: '14px', marginBottom: '8px' }}>Bench Notes & Calibration Conditions</h3>
                    <textarea
                      rows={4}
                      value={run.notes}
                      onChange={(e) => updateRunField(run.id, 'notes', e.target.value)}
                      placeholder="Record instruments, ambient conditions, and calibration settings..."
                      style={{
                        width: '100%',
                        padding: '10px 12px',
                        fontSize: '13px',
                        lineHeight: 1.6,
                        fontFamily: 'var(--sans)',
                        borderRadius: 'var(--radius)',
                        border: '1px solid var(--line)',
                        background: 'var(--paper)',
                      }}
                    />
                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: '10px' }}>
                      <button className="btn primary" onClick={handleSaveObservations}>
                        Save observations
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  <MeasureTable
                    measurements={run.measurements}
                    nominalOhm={protocol?.nominal ?? (Number(run.resistor) || 220)}
                    tolerancePercent={protocol?.tolerancePercent ?? 5}
                    onUpdate={(trialId, field, value) => updateMeasurement(run.id, trialId, field, value)}
                    onAdd={() => addTrial(run.id)}
                    onRemove={(trialId) => removeTrial(run.id, trialId)}
                  />

                  <EquipmentConditions
                    resistor={run.resistor}
                    settings={run.settings}
                    notes={run.notes}
                    nominalHint={protocol?.nominal || 220}
                    onUpdate={(field, val) => updateRunField(run.id, field, val)}
                    onSave={handleSaveObservations}
                    onAttachEvidence={() => setIsEvidenceModalOpen(true)}
                  />
                </>
              )}
            </>
          )}

          {/* TAB 3: EVIDENCE VIEW */}
          {activeTab === 'Evidence' && (
            <div className="section">
              <div className="section-head">
                <div>
                  <h2>Supporting evidence</h2>
                  <p className="small muted">
                    Photographs and bench observation records attached to this experiment.
                  </p>
                </div>
                <button className="btn primary" onClick={() => setIsEvidenceModalOpen(true)}>
                  <Paperclip size={14} />
                  <span>Attach evidence</span>
                </button>
              </div>

              <EvidenceGrid
                items={run.evidence}
                onDelete={(evidenceId) => deleteEvidence(run.id, evidenceId)}
              />
            </div>
          )}

          {/* TAB 4: FINDINGS VIEW */}
          {activeTab === 'Findings' && (
            <div className="section">
              <div className="section-head">
                <div>
                  <h2>Verification findings</h2>
                  <p className="small muted">
                    Discrepancies flagged by deterministic checks and semantic extraction.
                  </p>
                </div>
                <Tag variant={run.findings.length > 0 ? 'warn' : 'ok'}>
                  {run.findings.length} findings
                </Tag>
              </div>

              {run.findings.length === 0 ? (
                <div className="callout" style={{ background: 'var(--selected)', borderColor: 'var(--green)' }}>
                  <p style={{ color: 'var(--green-dark)', fontWeight: 500 }}>
                    No open findings recorded. All active verification checks are satisfied.
                  </p>
                </div>
              ) : (
                run.findings.map((f) => (
                  <FindingCard
                    key={f.id}
                    finding={f}
                    onToggleReview={() => toggleFindingReview(run.id, f.id)}
                    onApplyAction={(action, rationale, corrRev) =>
                      applyReviewAction(run.id, f.id, action, rationale, corrRev)
                    }
                    onNavigateStep={handleStepNavigation}
                  />
                ))
              )}
            </div>
          )}

          {/* TAB 5: REPORT VIEW */}
          {activeTab === 'Report' && (
            <div className="report">
              <div className="eyebrow" style={{ color: 'var(--green)', marginBottom: '4px' }}>
                LABTRACE / EXPERIMENTAL RECORD
              </div>
              <h1>{run.title}</h1>
              <div className="report-meta">
                {run.id} · Protocol v{run.protocolVersion} ·{' '}
                {new Date(run.created).toLocaleDateString(undefined, {
                  year: 'numeric',
                  month: 'short',
                  day: 'numeric',
                })}
              </div>

              <div className="callout warn" style={{ marginBottom: '20px' }}>
                <strong>Disclaimer:</strong> This report describes recorded documentation completeness ({completeness.percent}%).
                It does not certify that the experiment was performed correctly or is reproducible.
              </div>

              <h2>Measurements & Observations</h2>
              {matchedCase && run.trials ? (
                <div className="table-wrap" style={{ margin: '10px 0 16px' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Trial</th>
                        {(run.fields || matchedCase.fields).map((f) => (
                          <th key={f}>{f}</th>
                        ))}
                        <th>Calculated ({matchedCase.unit})</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {run.trials.map((row, idx) => {
                        const evalResult = trialEvaluations[idx] || evaluateCase(matchedCase, row);
                        return (
                          <tr key={idx}>
                            <td className="mono">{idx + 1}</td>
                            {row.map((cell, cIdx) => (
                              <td key={cIdx} className="mono">
                                {cell || '—'}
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
                <div className="table-wrap" style={{ margin: '10px 0 16px' }}>
                  <table>
                    <thead>
                      <tr>
                        <th>Trial</th>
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

              <h2>Current documentation gaps</h2>
              {unresolvedChecks.length === 0 ? (
                <p className="small muted">None. All protocol checks satisfied.</p>
              ) : (
                <ul className="small" style={{ margin: '8px 0 16px 20px', lineHeight: 1.6 }}>
                  {unresolvedChecks.map((c) => (
                    <li key={c.id}>
                      <strong>{c.step} — {c.title}:</strong> {c.detail}
                    </li>
                  ))}
                </ul>
              )}

              <h2>Observation notes</h2>
              <p className="small" style={{ lineHeight: 1.6 }}>
                {run.notes || 'No bench notes recorded.'}
              </p>
            </div>
          )}
        </div>

        {/* RIGHT ASIDE: REVIEW PANEL & COMPLETENESS */}
        <aside className="aside">
          <div className="section">
            <div className="section-head">
              <div>
                <h2>Documentation review</h2>
                <p className="small muted">
                  {unresolvedChecks.length} unresolved {unresolvedChecks.length === 1 ? 'item' : 'items'}
                </p>
              </div>
            </div>

            {unresolvedChecks.length === 0 ? (
              <div className="callout" style={{ background: 'var(--selected)', borderColor: 'var(--green)' }}>
                <p className="small" style={{ color: 'var(--green-dark)', fontWeight: 500 }}>
                  All configured checks satisfied.
                </p>
              </div>
            ) : (
              unresolvedChecks.map((c) => (
                <div key={c.id} className="finding">
                  <div className="finding-title">
                    <span>
                      <span className="status-dot dot-warn" />
                      {c.title}
                    </span>
                    <Tag variant="warn">{c.step}</Tag>
                  </div>
                  <p>{c.detail}</p>
                  <div className="btns" style={{ marginTop: '8px' }}>
                    <button
                      className="btn ghost"
                      style={{ fontSize: '11px', padding: '3px 8px' }}
                      onClick={() => handleStepNavigation(c.step)}
                    >
                      View step {c.step}
                    </button>
                  </div>
                </div>
              ))
            )}

            <CompletenessMeter completeness={completeness} />
          </div>
        </aside>
      </div>

      <EvidenceUploadDialog
        isOpen={isEvidenceModalOpen}
        onClose={() => setIsEvidenceModalOpen(false)}
        onAttach={(item) => addEvidence(run.id, item)}
        availableSteps={protocol?.steps.map((s) => ({ id: s.id, text: s.text }))}
      />
    </div>
  );
};

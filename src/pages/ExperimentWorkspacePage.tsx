import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { CheckCircle2, Paperclip } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { Tag } from '../components/feedback/Tag';
import { MeasureTable } from '../components/scientific/MeasureTable';
import { EquipmentConditions } from '../components/scientific/EquipmentConditions';
import { FindingCard } from '../components/scientific/FindingCard';
import { EvidenceGrid } from '../components/evidence/EvidenceGrid';
import { EvidenceUploadDialog } from '../components/evidence/EvidenceUploadDialog';
import { CompletenessMeter } from '../components/feedback/CompletenessMeter';
import { calculateCompleteness } from '../domain/validation/deterministicRules';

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
                <strong>Nominal Resistance:</strong> {protocol?.nominal} Ω ·{' '}
                <strong>Required Paired Readings:</strong> {protocol?.requiredTrials}
              </div>
            </div>
          )}

          {/* TAB 2: OBSERVATIONS VIEW */}
          {activeTab === 'Observations' && (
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

              <h2>Measurements</h2>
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

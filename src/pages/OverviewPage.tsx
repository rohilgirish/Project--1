import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, ArrowRight, Sparkles, Filter, Archive } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { StatCard } from '../components/feedback/StatCard';
import { Tag } from '../components/feedback/Tag';
import { Dialog } from '../components/feedback/Dialog';
import { calculateCompleteness } from '../domain/validation/deterministicRules';
import { labCases } from '../features/labCatalog/cases';

export const OverviewPage: React.FC = () => {
  const { state, createRun } = useWorkspace();
  const navigate = useNavigate();
  const [isNewRunOpen, setIsNewRunOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [selectedProtoId, setSelectedProtoId] = useState(state.protocols[0]?.id || 'P-001');
  const [showLegacyRuns, setShowLegacyRuns] = useState(false);

  // Multidisciplinary catalogue metrics
  const availableExperiments = labCases.length; // 100
  const uniqueDisciplines = useMemo(() => [...new Set(labCases.map((c) => c.discipline))], []);
  const scientificDisciplines = uniqueDisciplines.length; // 9
  const syntheticSampleTrials = labCases.length * 3; // 300

  // Actual saved workspace records (distinguished from catalogue templates)
  const actualSavedRecords = state.runs.length;
  const actualUploadedEvidence = state.runs.reduce((acc, r) => acc + r.evidence.length, 0);
  const actualReviewedFindings = state.runs.reduce((acc, r) => acc + (r.findings?.length || 0), 0);

  // Featured multidisciplinary experiments as mandated
  const featuredIds = ['LAB-031', 'LAB-045', 'LAB-072', 'LAB-081', 'LAB-095', 'LAB-100'];
  const featuredCases = useMemo(() => labCases.filter((c) => featuredIds.includes(c.id)), []);

  const handleCreateRun = () => {
    const run = createRun(newTitle, selectedProtoId);
    setIsNewRunOpen(false);
    setNewTitle('');
    navigate(`/runs/${run.id}`);
  };

  return (
    <div>
      <div className="page-head">
        <div className="page-head-titles">
          <div className="eyebrow">RESEARCH WORKSPACE</div>
          <h1>Experimental records</h1>
          <p>Scientific experiment verification and research integrity platform across 9 multidisciplinary laboratory domains.</p>
        </div>

        <div className="btns">
          <Link to="/experiments" className="btn primary">
            <span>Explore 100 experiments</span>
            <ArrowRight size={14} />
          </Link>
          <button className="btn ghost" onClick={() => setIsNewRunOpen(true)}>
            <Plus size={14} />
            <span>New experiment</span>
          </button>
        </div>
      </div>

      {/* Multidisciplinary Platform Statistics */}
      <div className="stats" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', marginBottom: '24px' }}>
        <StatCard label="Available experiments" value={availableExperiments} />
        <StatCard label="Scientific disciplines" value={scientificDisciplines} />
        <StatCard label="Synthetic sample trials" value={syntheticSampleTrials} />
        <StatCard label="Saved workspace runs" value={actualSavedRecords} />
        <StatCard label="Reviewed findings" value={actualReviewedFindings} />
        <StatCard label="Uploaded evidence" value={actualUploadedEvidence} />
      </div>

      {/* Featured Multidisciplinary Experiments */}
      <div className="section" style={{ marginBottom: '24px' }}>
        <div className="section-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={16} style={{ color: 'var(--green)' }} />
            <h2 style={{ margin: 0 }}>Featured Multidisciplinary Experiments</h2>
          </div>
          <Link to="/experiments" className="btn ghost" style={{ fontSize: '12px', padding: '4px 10px' }}>
            <span>View all 100</span>
            <ArrowRight size={12} />
          </Link>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Experiment</th>
                <th>Discipline</th>
                <th>Model / Formula</th>
                <th>Target Reference</th>
                <th>Verification Objective</th>
                <th style={{ width: '70px' }}></th>
              </tr>
            </thead>
            <tbody>
              {featuredCases.map((c) => (
                <tr key={c.id} className="click" onClick={() => navigate(`/experiments/${c.id}`)}>
                  <td>
                    <div className="table-name">{c.title}</div>
                    <div className="mono small muted">{c.id}</div>
                  </td>
                  <td>
                    <Tag variant="default">{c.discipline}</Tag>
                  </td>
                  <td className="mono small">{c.formula}</td>
                  <td className="mono small">
                    {c.target} {c.unit}
                  </td>
                  <td className="small muted" style={{ maxWidth: '280px' }}>
                    {c.note}
                  </td>
                  <td>
                    <Link
                      to={`/experiments/${c.id}`}
                      className="btn ghost"
                      style={{ fontSize: '11px', padding: '3px 8px' }}
                      onClick={(e) => e.stopPropagation()}
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Discipline Quick Navigation Shortcuts */}
      <div className="section" style={{ padding: '16px', marginBottom: '24px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '12px' }}>
          <Filter size={16} style={{ color: 'var(--muted)' }} />
          <h3 style={{ margin: 0, fontSize: '14px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
            Scientific Discipline Shortcuts
          </h3>
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
          {uniqueDisciplines.map((d) => {
            const count = labCases.filter((c) => c.discipline === d).length;
            return (
              <Link
                key={d}
                to={`/experiments?discipline=${encodeURIComponent(d)}`}
                className="btn ghost"
                style={{ fontSize: '12px', padding: '6px 12px' }}
              >
                <span>{d}</span>
                <span className="mono small muted" style={{ marginLeft: '4px' }}>
                  ({count})
                </span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Workspace Research Records & Archived Demonstrations */}
      <div className="section">
        <div className="section-head">
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Archive size={16} style={{ color: 'var(--muted)' }} />
            <h2 style={{ margin: 0 }}>Recent experiments & Workspace Records</h2>
          </div>
          <button
            className="btn ghost"
            style={{ fontSize: '11px', padding: '3px 8px' }}
            onClick={() => setShowLegacyRuns(!showLegacyRuns)}
          >
            {showLegacyRuns ? 'Hide legacy demo runs' : 'Show legacy demo runs'}
          </button>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Experiment</th>
                <th>Protocol</th>
                <th>Documentation</th>
                <th>Category</th>
                <th>Status</th>
                <th style={{ width: '80px' }}></th>
              </tr>
            </thead>
            <tbody>
              {state.runs.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '24px' }} className="muted">
                    No active workspace runs saved. Use "New experiment" to start a custom run, or browse the 100-case library.
                  </td>
                </tr>
              ) : (
                state.runs
                  .filter((r) => showLegacyRuns || !['LT-001','LT-002'].includes(r.id))
                  .map((r) => {
                    const comp = calculateCompleteness(r.checks);
                    const isLegacy = ['LT-001','LT-002'].includes(r.id);
                    return (
                      <tr
                        key={r.id}
                        className="click"
                        onClick={() => navigate(`/runs/${r.id}`)}
                      >
                        <td>
                          <div className="table-name">{r.title}</div>
                          <div className="mono small muted">{r.id}</div>
                        </td>
                        <td>
                          <Tag variant="default">v{r.protocolVersion}</Tag>
                        </td>
                        <td className="mono">
                          {comp.done}/{comp.total}
                        </td>
                        <td>
                          {isLegacy ? (
                            <Tag variant="warn">Legacy Demo</Tag>
                          ) : (
                            <Tag variant="ok">Workspace Record</Tag>
                          )}
                        </td>
                        <td>
                          <Tag variant={r.status === 'Completed' ? 'ok' : 'default'}>
                            {r.status}
                          </Tag>
                        </td>
                        <td>
                          <Link
                            to={`/runs/${r.id}`}
                            className="btn ghost"
                            style={{ fontSize: '11px', padding: '3px 8px' }}
                            onClick={(e) => e.stopPropagation()}
                          >
                            Open
                          </Link>
                        </td>
                      </tr>
                    );
                  })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <Dialog
        isOpen={isNewRunOpen}
        title="New experiment"
        onClose={() => setIsNewRunOpen(false)}
        footer={
          <>
            <button className="btn ghost" onClick={() => setIsNewRunOpen(false)}>
              Cancel
            </button>
            <button className="btn primary" onClick={handleCreateRun}>
              Create experiment
            </button>
          </>
        }
      >
        <div className="field">
          <label htmlFor="run-title">Experiment title</label>
          <input
            id="run-title"
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="e.g. Interferometer Wavelength Verification — Series 1"
          />
        </div>

        <div className="field">
          <label htmlFor="run-protocol">Experimental protocol</label>
          <select
            id="run-protocol"
            value={selectedProtoId}
            onChange={(e) => setSelectedProtoId(e.target.value)}
          >
            {state.protocols.map((p) => (
              <option key={p.id} value={p.id}>
                {p.id}: {p.title} (v{p.version})
              </option>
            ))}
          </select>
          <small>The experiment run will be bound to an immutable snapshot of this protocol.</small>
        </div>
      </Dialog>
    </div>
  );
};

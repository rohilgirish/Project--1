import React, { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Plus,
  ArrowRight,
  Sparkles,
  Archive,
  Layers,
  Atom,
  Zap,
  FlaskConical,
  Flame,
  Radio,
  Droplets,
  Activity,
  Scale,
  Cpu,
  ChevronRight,
} from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { StatCard } from '../components/feedback/StatCard';
import { Tag } from '../components/feedback/Tag';
import { Dialog } from '../components/feedback/Dialog';
import { SearchableSelect } from '../components/feedback/SearchableSelect';
import { calculateCompleteness } from '../domain/validation/deterministicRules';
import { labCases } from '../features/labCatalog/cases';
import { MathFormula } from '../components/scientific/MathFormula';

export const OverviewPage: React.FC = () => {
  const { state, createRun, firebase, loadMultidisciplinaryDemoRuns } = useWorkspace();
  const navigate = useNavigate();
  const [isNewRunOpen, setIsNewRunOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [selectedProtoId, setSelectedProtoId] = useState(
    state.protocols.find((p) => p.id === 'P-LAB-045')?.id || state.protocols[0]?.id || 'P-001'
  );
  const [showLegacyRuns, setShowLegacyRuns] = useState(false);

  const protocolOptions = useMemo(() => {
    return [...state.protocols]
      .sort((a, b) => a.title.localeCompare(b.title))
      .map((p) => ({
        value: p.id,
        label: `${p.templateId || p.id} · ${p.title}`,
        sublabel: `${p.discipline} · v${p.version} (${p.id})`,
        keywords: `${p.id} ${p.templateId || ''} ${p.title} ${p.discipline}`,
      }));
  }, [state.protocols]);

  // Multidisciplinary catalogue metrics
  const availableExperiments = labCases.length; // 100
  const uniqueDisciplines = useMemo(() => [...new Set(labCases.map((c) => c.discipline))], []);
  const scientificDisciplines = uniqueDisciplines.length; // 9
  const syntheticSampleTrials = labCases.length * 3; // 300

  // Actual saved workspace records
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

  // Icon mapping for the 9 scientific disciplines
  const getDisciplineIcon = (d: string) => {
    switch (d) {
      case 'Physics & Optical Sciences':
        return <Atom size={18} />;
      case 'Electronics & Electrical Engineering':
        return <Zap size={18} />;
      case 'Chemistry & Analytical Sciences':
        return <FlaskConical size={18} />;
      case 'Materials Science & Characterization':
        return <Layers size={18} />;
      case 'Mechanical & Thermal Engineering':
        return <Flame size={18} />;
      case 'Signal Processing & Control Systems':
        return <Radio size={18} />;
      case 'Environmental Engineering':
        return <Droplets size={18} />;
      case 'Biomedical Engineering & Instrumentation':
        return <Activity size={18} />;
      case 'Metrology & Quality Assurance':
        return <Scale size={18} />;
      default:
        return <Sparkles size={18} />;
    }
  };

  return (
    <div>
      {/* Compact Forest-Green Hero (Linear/Nature Style) */}
      <div className="hero-forest">
        <div className="eyebrow">LABTRACE AI · SCIENTIFIC RESEARCH & VERIFICATION WORKSPACE</div>
        <h1>Experimental records</h1>
        <p>
          Offline-first scientific workspace for experimental verification, evidence intelligence and
          responsible hybrid AI across 100 benchmark experiments in nine laboratory disciplines.
        </p>

        <div className="hero-actions">
          <Link to="/experiments" className="btn-hero-primary">
            <Layers size={15} />
            <span>Explore 100 experiments</span>
            <ArrowRight size={14} />
          </Link>
          <button className="btn-hero-ghost" onClick={() => setIsNewRunOpen(true)}>
            <Plus size={15} />
            <span>New experiment run</span>
          </button>
          {state.runs.filter((r) => !['LT-001', 'LT-002'].includes(r.id)).length === 0 && (
            <button className="btn-hero-ghost" onClick={() => loadMultidisciplinaryDemoRuns()}>
              <Sparkles size={15} />
              <span>Load synthetic demo runs</span>
            </button>
          )}
        </div>
      </div>

      {state.runs.filter((r) => !['LT-001', 'LT-002'].includes(r.id)).length === 0 && (
        <div className="callout" style={{ marginBottom: '20px', background: 'var(--surface)', borderColor: 'var(--line)' }}>
          <strong>Templates vs. Saved Runs:</strong> The library provides <strong>100 experiment templates</strong> across 9 disciplines, while Reports, Evidence Library, and Review Queue reflect <strong>saved workspace runs</strong> (currently 2 initial Ohm’s law demo records). Create a run from any template or click <strong>Load synthetic demo runs</strong> to populate representative multidisciplinary examples.
        </div>
      )}

      {/* Multidisciplinary Platform Statistics */}
      <div
        className="stats"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
          gap: '12px',
          marginBottom: '24px',
        }}
      >
        <StatCard label="Available experiments" value={availableExperiments} />
        <StatCard label="Scientific disciplines" value={scientificDisciplines} />
        <StatCard label="Synthetic sample trials" value={syntheticSampleTrials} />
        <StatCard label="Saved workspace runs" value={actualSavedRecords} />
        <StatCard label="Reviewed findings" value={actualReviewedFindings} />
        <StatCard label="Uploaded evidence" value={actualUploadedEvidence} />
      </div>

      {/* Nine Scientific Discipline Shortcuts */}
      <div style={{ marginBottom: '28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <div className="eyebrow" style={{ color: 'var(--green-dark)', margin: 0 }}>
              SCIENTIFIC DISCIPLINES (9)
            </div>
          </div>
          <span className="small muted">Click any discipline to filter the library</span>
        </div>

        <div className="discipline-grid">
          {uniqueDisciplines.map((d) => {
            const count = labCases.filter((c) => c.discipline === d).length;
            return (
              <Link
                key={d}
                to={`/experiments?discipline=${encodeURIComponent(d)}`}
                className="discipline-card"
              >
                <div className="discipline-card-left">
                  <div className="discipline-icon-wrap">{getDisciplineIcon(d)}</div>
                  <div className="discipline-name">{d}</div>
                </div>
                <span className="discipline-count-pill">{count}</span>
              </Link>
            );
          })}
        </div>
      </div>

      {/* Featured Multidisciplinary Experiments (Linear-style Cards) */}
      <div style={{ marginBottom: '28px' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '14px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Sparkles size={16} style={{ color: 'var(--green)' }} />
            <h2 style={{ margin: 0, fontSize: '18px', fontFamily: 'var(--serif)', fontWeight: 600 }}>
              Featured Multidisciplinary Experiments
            </h2>
          </div>
          <Link to="/experiments" className="btn ghost" style={{ fontSize: '12px', padding: '4px 10px' }}>
            <span>View all 100</span>
            <ArrowRight size={12} />
          </Link>
        </div>

        <div className="experiment-cards-grid">
          {featuredCases.map((c) => (
            <Link key={c.id} to={`/experiments/${c.id}`} className="experiment-card">
              <div>
                <div className="experiment-card-head">
                  <span className="experiment-id-pill">{c.id}</span>
                  <span className="experiment-discipline-badge">{c.discipline}</span>
                </div>

                <h3 className="experiment-card-title" style={{ marginTop: '10px' }}>
                  {c.title}
                </h3>
              </div>

              <div className="experiment-card-formula">
                <MathFormula formula={c.formula} />
              </div>

              <div className="small muted" style={{ lineHeight: 1.45, fontSize: '12px', minHeight: '36px' }}>
                {c.note.length > 95 ? c.note.slice(0, 95) + '…' : c.note}
              </div>

              <div className="experiment-card-footer">
                <div className="experiment-card-ref">
                  <span className="experiment-card-ref-label">Target:</span>
                  <span className="experiment-card-ref-val">
                    {c.target} {c.unit} (±{c.tolerance}{c.toleranceKind === 'percent' ? '%' : ''})
                  </span>
                </div>
                <div className="experiment-card-arrow">
                  <ChevronRight size={16} />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </div>

      {/* Live AI Model & Gateway Status */}
      <div
        className="section"
        style={{
          background: 'var(--paper)',
          border: '1px solid var(--line)',
          padding: '18px 20px',
          marginBottom: '28px',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Cpu size={16} style={{ color: 'var(--green)' }} />
            <h3 style={{ margin: 0, fontSize: '13px', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Inference Gateway & Attestation Status
            </h3>
          </div>
          <Link to="/setup" className="btn ghost" style={{ fontSize: '11px', padding: '3px 8px' }}>
            Gateway Settings
          </Link>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '12px' }}>
          <div style={{ background: 'var(--surface)', padding: '12px 14px', borderRadius: 'var(--radius)', border: '1px solid var(--line)' }}>
            <div className="muted" style={{ fontSize: '11px', marginBottom: '4px' }}>FIREBASE APP CHECK ATTESTATION</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '13px' }}>
              <span className="status-dot" />
              <span>{firebase.status === 'INITIALIZED' ? 'Enforced (labtrace-ai-6bd20)' : 'Standby'}</span>
            </div>
          </div>

          <div style={{ background: 'var(--surface)', padding: '12px 14px', borderRadius: 'var(--radius)', border: '1px solid var(--line)' }}>
            <div className="muted" style={{ fontSize: '11px', marginBottom: '4px' }}>CLOUD MODEL (CONSENT-GATED)</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '13px' }}>
              <span className="status-dot" />
              <span>gemini-3.5-flash-lite (Active)</span>
            </div>
          </div>

          <div style={{ background: 'var(--surface)', padding: '12px 14px', borderRadius: 'var(--radius)', border: '1px solid var(--line)' }}>
            <div className="muted" style={{ fontSize: '11px', marginBottom: '4px' }}>CHROME PROMPT API (GEMINI NANO)</div>
            <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontWeight: 600, fontSize: '13px' }}>
              <span className="status-dot dot-warn" />
              <span>Local On-Device Standby</span>
            </div>
          </div>
        </div>
      </div>

      {/* Workspace Research Records & Archived Demonstrations */}
      <div className="section" style={{ padding: '20px' }}>
        <div className="section-head" style={{ marginBottom: '16px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Archive size={16} style={{ color: 'var(--muted)' }} />
            <h2 style={{ margin: 0, fontSize: '16px', fontFamily: 'var(--serif)' }}>
              Recent experiments & Workspace Records
            </h2>
          </div>
          <button
            className="btn ghost"
            style={{ fontSize: '12px', padding: '4px 10px' }}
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
                    No active workspace runs saved. Use "New experiment run" to start a custom run, or browse the 100-case library.
                  </td>
                </tr>
              ) : (
                state.runs
                  .filter((r) => showLegacyRuns || !['LT-001', 'LT-002'].includes(r.id))
                  .map((r) => {
                    const comp = calculateCompleteness(r.checks);
                    const isLegacy = ['LT-001', 'LT-002'].includes(r.id);
                    return (
                      <tr
                        key={r.id}
                        className="click"
                        onClick={() => navigate(`/runs/${r.id}`)}
                      >
                        <td>
                          <div className="table-name" style={{ fontWeight: 600 }}>{r.title}</div>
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
        title="New experiment run"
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
          <label htmlFor="run-protocol">Experimental protocol / template (100+)</label>
          <SearchableSelect
            id="run-protocol"
            ariaLabel="Experimental protocol"
            options={protocolOptions}
            value={selectedProtoId}
            onChange={setSelectedProtoId}
            placeholder="Search 100+ protocols..."
            searchPlaceholder="Search LAB-001..LAB-100, title, or discipline..."
          />
          <small>The experiment run will be bound to an immutable snapshot of this protocol.</small>
        </div>
      </Dialog>
    </div>
  );
};

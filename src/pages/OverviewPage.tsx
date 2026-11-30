import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, ArrowRight } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { StatCard } from '../components/feedback/StatCard';
import { Tag } from '../components/feedback/Tag';
import { Dialog } from '../components/feedback/Dialog';
import { calculateCompleteness } from '../domain/validation/deterministicRules';

export const OverviewPage: React.FC = () => {
  const { state, createRun } = useWorkspace();
  const navigate = useNavigate();
  const [isNewRunOpen, setIsNewRunOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [selectedProtoId, setSelectedProtoId] = useState(state.protocols[0]?.id || 'P-001');

  // Compute aggregated stats
  const totalRuns = state.runs.length;
  const totalProtocols = state.protocols.length;
  const totalEvidence = state.runs.reduce((acc, r) => acc + r.evidence.length, 0);
  const totalReviewItems = state.runs.reduce(
    (acc, r) => acc + calculateCompleteness(r.checks).unresolvedCount,
    0
  );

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
          <p>Track protocols, observations and documentation gaps across your laboratory runs.</p>
        </div>

        <div className="btns">
          <Link to="/lab-catalog" className="btn ghost">100 multidisciplinary case studies</Link>
          <button className="btn primary" onClick={() => setIsNewRunOpen(true)}>
            <Plus size={14} />
            <span>New experiment</span>
          </button>
        </div>
      </div>

      <div className="stats">
        <StatCard label="Experiments" value={totalRuns} />
        <StatCard label="Protocols" value={totalProtocols} />
        <StatCard label="Review items" value={totalReviewItems} />
        <StatCard label="Evidence records" value={totalEvidence} />
      </div>

      <div className="section">
        <div className="section-head">
          <h2>Recent experiments</h2>
          <Link to="/experiments" className="btn ghost" style={{ fontSize: '12px', padding: '4px 10px' }}>
            <span>All experiments</span>
            <ArrowRight size={12} />
          </Link>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Experiment</th>
                <th>Protocol</th>
                <th>Documentation</th>
                <th>Status</th>
                <th style={{ width: '80px' }}></th>
              </tr>
            </thead>
            <tbody>
              {state.runs.map((r) => {
                const comp = calculateCompleteness(r.checks);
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
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="section">
        <div className="section-head">
          <h2>Workspace notes</h2>
        </div>
        <h3>Local-first records</h3>
        <p className="small muted">
          Sample experiments are demonstration records. Browser records persist locally in storage.
          Deterministic mathematical rules verify nominal resistance, paired observations, and supporting evidence.
        </p>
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
            placeholder="e.g. Verification of Ohm’s law — Trial series 3"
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

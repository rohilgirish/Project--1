import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Search } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { Tag } from '../components/feedback/Tag';
import { Dialog } from '../components/feedback/Dialog';
import { calculateCompleteness } from '../domain/validation/deterministicRules';

export const ExperimentsPage: React.FC = () => {
  const { state, createRun } = useWorkspace();
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const [isNewRunOpen, setIsNewRunOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [selectedProtoId, setSelectedProtoId] = useState(state.protocols[0]?.id || 'P-001');

  const filteredRuns = state.runs.filter((r) => {
    const q = search.toLowerCase();
    return (
      r.title.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q) ||
      r.status.toLowerCase().includes(q)
    );
  });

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
          <div className="eyebrow">LABORATORY EXPERIMENTS</div>
          <h1>Experiment Runs</h1>
          <p>Index of experimental records, trials, observations and verification findings.</p>
        </div>

        <div className="btns">
          <Link to="/lab-catalog" className="btn ghost">100 multidisciplinary case studies</Link>
          <button className="btn primary" onClick={() => setIsNewRunOpen(true)}>
            <Plus size={14} />
            <span>New experiment</span>
          </button>
        </div>
      </div>

      <div className="section" style={{ padding: '12px 16px', marginBottom: '16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <Search size={16} style={{ color: 'var(--muted)' }} />
          <input
            type="text"
            placeholder="Search experiments by title, ID, or status..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ border: 'none', background: 'transparent', padding: '4px' }}
          />
        </div>
      </div>

      <div className="section">
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Experiment</th>
                <th>Protocol</th>
                <th>Documentation</th>
                <th>Created</th>
                <th>Status</th>
                <th style={{ width: '80px' }}></th>
              </tr>
            </thead>
            <tbody>
              {filteredRuns.length === 0 ? (
                <tr>
                  <td colSpan={6} style={{ textAlign: 'center', padding: '24px' }} className="muted">
                    No experiments match the filter criteria.
                  </td>
                </tr>
              ) : (
                filteredRuns.map((r) => {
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
                        {comp.done}/{comp.total} ({comp.percent}%)
                      </td>
                      <td className="small muted">
                        {new Date(r.created).toLocaleDateString(undefined, {
                          year: 'numeric',
                          month: 'short',
                          day: 'numeric',
                        })}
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
          <label htmlFor="run-title-modal">Experiment title</label>
          <input
            id="run-title-modal"
            type="text"
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="e.g. Verification of Ohm’s law — Run 3"
          />
        </div>

        <div className="field">
          <label htmlFor="run-proto-modal">Experimental protocol</label>
          <select
            id="run-proto-modal"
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

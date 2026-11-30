import React, { useState, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { Plus, Search, Filter, BookOpen, Archive } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { Tag } from '../components/feedback/Tag';
import { Dialog } from '../components/feedback/Dialog';
import { calculateCompleteness } from '../domain/validation/deterministicRules';
import { labCases } from '../features/labCatalog/cases';

export const ExperimentsPage: React.FC = () => {
  const { state, createRun } = useWorkspace();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Active view tab: 'catalogue' (default 100 cases) or 'workspace' (saved runs)
  const initialTab = searchParams.get('tab') === 'workspace' ? 'workspace' : 'catalogue';
  const [activeTab, setActiveTab] = useState<'catalogue' | 'workspace'>(initialTab);

  // Search & Filter state
  const initialDiscipline = searchParams.get('discipline') || '';
  const [search, setSearch] = useState('');
  const [discipline, setDiscipline] = useState(initialDiscipline);
  const [page, setPage] = useState(0);

  // New experiment dialog state
  const [isNewRunOpen, setIsNewRunOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [selectedProtoId, setSelectedProtoId] = useState(state.protocols[0]?.id || 'P-001');

  // Available unique disciplines across all 100 cases
  const allDisciplines = useMemo(() => [...new Set(labCases.map((c) => c.discipline))], []);

  // Sorted and filtered multidisciplinary cases
  const sortedAndFilteredCases = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = labCases.filter((c) => {
      const matchDiscipline = !discipline || c.discipline === discipline;
      const matchSearch =
        !q ||
        c.title.toLowerCase().includes(q) ||
        c.id.toLowerCase().includes(q) ||
        c.discipline.toLowerCase().includes(q) ||
        c.note.toLowerCase().includes(q) ||
        c.formula.toLowerCase().includes(q);
      return matchDiscipline && matchSearch;
    });

    // Sort by discipline, then by title (Requirement 4)
    return list.sort((a, b) => {
      if (a.discipline !== b.discipline) {
        return a.discipline.localeCompare(b.discipline);
      }
      return a.title.localeCompare(b.title);
    });
  }, [search, discipline]);

  // Pagination for 100 cases
  const pageSize = 20;
  const maxPage = Math.max(0, Math.ceil(sortedAndFilteredCases.length / pageSize) - 1);
  const activePage = Math.min(page, maxPage);
  const paginatedCases = sortedAndFilteredCases.slice(activePage * pageSize, (activePage + 1) * pageSize);

  // Workspace runs filtering
  const filteredRuns = useMemo(() => {
    const q = search.trim().toLowerCase();
    return state.runs.filter((r) => {
      if (!q) return true;
      return (
        r.title.toLowerCase().includes(q) ||
        r.id.toLowerCase().includes(q) ||
        r.status.toLowerCase().includes(q)
      );
    });
  }, [state.runs, search]);

  const handleCreateRun = () => {
    const run = createRun(newTitle, selectedProtoId);
    setIsNewRunOpen(false);
    setNewTitle('');
    navigate(`/runs/${run.id}`);
  };

  const handleDisciplineChange = (d: string) => {
    setDiscipline(d);
    setPage(0);
    if (d) {
      searchParams.set('discipline', d);
    } else {
      searchParams.delete('discipline');
    }
    setSearchParams(searchParams);
  };

  return (
    <div>
      <div className="page-head">
        <div className="page-head-titles">
          <div className="eyebrow">MULTIDISCIPLINARY EXPERIMENT CATALOGUE</div>
          <h1>Experiment Runs & Catalogue</h1>
          <p>
            100 multidisciplinary experiment cases across 9 scientific disciplines with deterministic verification,
            editable observations, and local AI-assisted evidence review.
          </p>
        </div>

        <div className="btns">
          <div style={{ display: 'inline-flex', background: 'var(--paper)', border: '1px solid var(--line)', borderRadius: '5px', padding: '2px' }}>
            <button
              className={`btn ${activeTab === 'catalogue' ? 'primary' : 'ghost'}`}
              style={{ padding: '6px 14px', fontSize: '13px' }}
              onClick={() => {
                setActiveTab('catalogue');
                searchParams.delete('tab');
                setSearchParams(searchParams);
              }}
            >
              <BookOpen size={13} style={{ marginRight: '6px' }} />
              <span>100-Case Catalogue</span>
            </button>
            <button
              className={`btn ${activeTab === 'workspace' ? 'primary' : 'ghost'}`}
              style={{ padding: '6px 14px', fontSize: '13px' }}
              onClick={() => {
                setActiveTab('workspace');
                searchParams.set('tab', 'workspace');
                setSearchParams(searchParams);
              }}
            >
              <Archive size={13} style={{ marginRight: '6px' }} />
              <span>Workspace Runs ({state.runs.length})</span>
            </button>
          </div>

          <button className="btn primary" onClick={() => setIsNewRunOpen(true)}>
            <Plus size={14} />
            <span>New experiment</span>
          </button>
        </div>
      </div>

      {activeTab === 'catalogue' && (
        <>
          <div className="callout" style={{ marginBottom: '16px', background: 'var(--paper)', border: '1px solid var(--line)' }}>
            <strong>Multidisciplinary Synthetic Library:</strong> Exactly 100 standardized cases across 9 scientific
            disciplines (Physics & Optical Sciences, Chemistry & Analytical Sciences, Mechanical & Thermal Engineering,
            Signal Processing & Control Systems, Environmental Engineering, Biomedical Engineering & Instrumentation,
            Metrology & Quality Assurance, Electronics & Electrical Engineering, Materials Science & Characterization).
            All measurements are synthetic teaching references for integrity verification.
          </div>

          {/* Search, Discipline Filters, and Count */}
          <div className="section" style={{ padding: '16px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'center', justifyContent: 'space-between' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1', minWidth: '260px' }}>
                <Search size={16} style={{ color: 'var(--muted)' }} />
                <input
                  type="text"
                  placeholder="Search experiments by title, ID, formula, or discipline..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(0);
                  }}
                  style={{ width: '100%' }}
                />
              </div>

              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <Filter size={15} style={{ color: 'var(--muted)' }} />
                <select
                  value={discipline}
                  onChange={(e) => handleDisciplineChange(e.target.value)}
                  style={{ minWidth: '220px' }}
                >
                  <option value="">All 9 Disciplines ({labCases.length})</option>
                  {allDisciplines.map((d) => {
                    const count = labCases.filter((c) => c.discipline === d).length;
                    return (
                      <option key={d} value={d}>
                        {d} ({count})
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>

            <div style={{ marginTop: '10px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <span className="small muted">
                Showing {sortedAndFilteredCases.length} of {labCases.length} multidisciplinary experiments
                {discipline ? ` in ${discipline}` : ''}
              </span>
              {discipline && (
                <button
                  className="btn ghost"
                  style={{ fontSize: '11px', padding: '2px 8px' }}
                  onClick={() => handleDisciplineChange('')}
                >
                  Clear discipline filter
                </button>
              )}
            </div>
          </div>

          {/* Catalogue Table */}
          <div className="section">
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Experiment</th>
                    <th>Discipline</th>
                    <th>Calculation Model</th>
                    <th>Target Reference</th>
                    <th>Evidence Review Focus</th>
                    <th style={{ width: '80px' }}>Action</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedCases.length === 0 ? (
                    <tr>
                      <td colSpan={6} style={{ textAlign: 'center', padding: '24px' }} className="muted">
                        No experiment cases match the search criteria.
                      </td>
                    </tr>
                  ) : (
                    paginatedCases.map((c) => (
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
                          {c.target} {c.unit} (±{c.tolerance}
                          {c.toleranceKind === 'percent' ? '%' : ' ' + c.unit})
                        </td>
                        <td className="small muted" style={{ maxWidth: '320px' }}>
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
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {maxPage > 0 && (
              <div
                className="btns"
                style={{
                  padding: '12px 16px',
                  justifyContent: 'space-between',
                  borderTop: '1px solid var(--line)',
                  alignItems: 'center',
                }}
              >
                <button
                  className="btn ghost"
                  disabled={activePage === 0}
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                >
                  Previous
                </button>
                <span className="small muted">
                  Page {activePage + 1} of {maxPage + 1} ({sortedAndFilteredCases.length} cases)
                </span>
                <button
                  className="btn ghost"
                  disabled={activePage >= maxPage}
                  onClick={() => setPage((p) => Math.min(maxPage, p + 1))}
                >
                  Next
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {activeTab === 'workspace' && (
        <>
          <div className="section" style={{ padding: '12px 16px', marginBottom: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <Search size={16} style={{ color: 'var(--muted)' }} />
              <input
                type="text"
                placeholder="Search experiments by title, ID, or status..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                style={{ border: 'none', background: 'transparent', padding: '4px', width: '100%' }}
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
                    <th>Category</th>
                    <th>Created</th>
                    <th>Status</th>
                    <th style={{ width: '80px' }}></th>
                  </tr>
                </thead>
                <tbody>
                  {filteredRuns.length === 0 ? (
                    <tr>
                      <td colSpan={7} style={{ textAlign: 'center', padding: '24px' }} className="muted">
                        No workspace runs found.
                      </td>
                    </tr>
                  ) : (
                    filteredRuns.map((r) => {
                      const comp = calculateCompleteness(r.checks);
                      const isLegacy = r.id.startsWith('LT-00');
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
                          <td>
                            {isLegacy ? (
                              <Tag variant="warn">Legacy Demo</Tag>
                            ) : (
                              <Tag variant="ok">Workspace Record</Tag>
                            )}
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
        </>
      )}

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

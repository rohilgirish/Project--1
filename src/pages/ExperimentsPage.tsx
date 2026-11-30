import React, { useState, useMemo } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  Plus,
  Search,
  BookOpen,
  Archive,
  LayoutGrid,
  List,
  ChevronRight,
  ChevronLeft,
  X,
  Atom,
  Zap,
  FlaskConical,
  Layers,
  Flame,
  Radio,
  Droplets,
  Activity,
  Scale,
  Sparkles,
} from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { Tag } from '../components/feedback/Tag';
import { Dialog } from '../components/feedback/Dialog';
import { calculateCompleteness } from '../domain/validation/deterministicRules';
import { labCases } from '../features/labCatalog/cases';
import { MathFormula } from '../components/scientific/MathFormula';

export const ExperimentsPage: React.FC = () => {
  const { state, createRun } = useWorkspace();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  // Active view tab: 'catalogue' (default 100 cases) or 'workspace' (saved runs)
  const initialTab = searchParams.get('tab') === 'workspace' ? 'workspace' : 'catalogue';
  const [activeTab, setActiveTab] = useState<'catalogue' | 'workspace'>(initialTab);

  // View mode for catalogue: 'grid' or 'table'
  const [viewMode, setViewMode] = useState<'grid' | 'table'>('grid');

  // Search, Discipline Filter, and Sort state
  const initialDiscipline = searchParams.get('discipline') || '';
  const [search, setSearch] = useState('');
  const [discipline, setDiscipline] = useState(initialDiscipline);
  const [sortBy, setSortBy] = useState<'id' | 'discipline' | 'title'>('discipline');
  const [page, setPage] = useState(0);

  // New experiment dialog state
  const [isNewRunOpen, setIsNewRunOpen] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [selectedProtoId, setSelectedProtoId] = useState(state.protocols[0]?.id || 'P-001');

  // Available unique disciplines across all 100 cases
  const allDisciplines = useMemo(() => [...new Set(labCases.map((c) => c.discipline))], []);

  // Icon mapping for disciplines
  const getDisciplineIcon = (d: string) => {
    switch (d) {
      case 'Physics & Optical Sciences':
        return <Atom size={16} />;
      case 'Electronics & Electrical Engineering':
        return <Zap size={16} />;
      case 'Chemistry & Analytical Sciences':
        return <FlaskConical size={16} />;
      case 'Materials Science & Characterization':
        return <Layers size={16} />;
      case 'Mechanical & Thermal Engineering':
        return <Flame size={16} />;
      case 'Signal Processing & Control Systems':
        return <Radio size={16} />;
      case 'Environmental Engineering':
        return <Droplets size={16} />;
      case 'Biomedical Engineering & Instrumentation':
        return <Activity size={16} />;
      case 'Metrology & Quality Assurance':
        return <Scale size={16} />;
      default:
        return <Sparkles size={16} />;
    }
  };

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

    return list.sort((a, b) => {
      if (sortBy === 'id') {
        return a.id.localeCompare(b.id);
      }
      if (sortBy === 'title') {
        return a.title.localeCompare(b.title);
      }
      // Default: discipline first, then title
      if (a.discipline !== b.discipline) {
        return a.discipline.localeCompare(b.discipline);
      }
      return a.title.localeCompare(b.title);
    });
  }, [search, discipline, sortBy]);

  // Pagination for 100 cases (grid: 24, table: 20)
  const pageSize = viewMode === 'grid' ? 24 : 20;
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
    const next = discipline === d ? '' : d;
    setDiscipline(next);
    setPage(0);
    if (next) {
      searchParams.set('discipline', next);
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
          <h1>Experiment library</h1>
          <p>
            100 multidisciplinary experiment cases across 9 scientific disciplines with deterministic verification,
            editable observations, and local AI-assisted evidence review.
          </p>
        </div>

        <div className="btns">
          <div
            style={{
              display: 'inline-flex',
              background: 'var(--paper)',
              border: '1px solid var(--line)',
              borderRadius: 'var(--radius)',
              padding: '2px',
            }}
          >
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
          {/* Nine Visual Discipline Cards at Top of Library */}
          <div style={{ marginBottom: '20px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <span className="eyebrow" style={{ color: 'var(--muted)', margin: 0 }}>
                Filter by scientific discipline
              </span>
              {discipline && (
                <button
                  className="btn ghost"
                  style={{ fontSize: '11px', padding: '2px 8px' }}
                  onClick={() => handleDisciplineChange('')}
                >
                  <X size={12} style={{ marginRight: '4px' }} />
                  <span>Show all 100 cases</span>
                </button>
              )}
            </div>

            <div className="discipline-grid" style={{ marginBottom: '16px' }}>
              {allDisciplines.map((d) => {
                const count = labCases.filter((c) => c.discipline === d).length;
                const isSelected = discipline === d;
                return (
                  <div
                    key={d}
                    className={`discipline-card ${isSelected ? 'active' : ''}`}
                    onClick={() => handleDisciplineChange(d)}
                  >
                    <div className="discipline-card-left">
                      <div className="discipline-icon-wrap">{getDisciplineIcon(d)}</div>
                      <div className="discipline-name" style={{ fontWeight: isSelected ? 600 : 500 }}>
                        {d}
                      </div>
                    </div>
                    <span className="discipline-count-pill">{count}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Search, Filter, Sort & View Toggle Controls */}
          <div
            className="section"
            style={{
              padding: '16px',
              marginBottom: '16px',
              display: 'flex',
              flexDirection: 'column',
              gap: '12px',
            }}
          >
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                gap: '12px',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              {/* Search input */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1', minWidth: '260px' }}>
                <Search size={16} style={{ color: 'var(--muted)' }} />
                <input
                  type="text"
                  aria-label="Search experiment catalogue"
                  placeholder="Search experiments by title, ID or formula..."
                  value={search}
                  onChange={(e) => {
                    setSearch(e.target.value);
                    setPage(0);
                  }}
                  style={{ width: '100%' }}
                />
                {search && (
                  <button
                    onClick={() => setSearch('')}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}
                    aria-label="Clear search"
                  >
                    <X size={15} />
                  </button>
                )}
              </div>

              {/* Sort selector */}
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span className="small muted">Sort by:</span>
                <select
                  aria-label="Sort experiments"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as 'id' | 'discipline' | 'title')}
                  style={{ fontSize: '13px', padding: '6px 10px', borderRadius: 'var(--radius)' }}
                >
                  <option value="discipline">Discipline (Default)</option>
                  <option value="id">Experiment ID (LAB-001…)</option>
                  <option value="title">Title (A-Z)</option>
                </select>
              </div>

              {/* Grid / Table View Mode Toggle */}
              <div className="view-toggle" role="group" aria-label="View mode toggle">
                <button
                  className={`view-toggle-btn ${viewMode === 'grid' ? 'active' : ''}`}
                  onClick={() => setViewMode('grid')}
                  aria-label="Grid view"
                >
                  <LayoutGrid size={14} />
                  <span>Grid</span>
                </button>
                <button
                  className={`view-toggle-btn ${viewMode === 'table' ? 'active' : ''}`}
                  onClick={() => setViewMode('table')}
                  aria-label="Table view"
                >
                  <List size={14} />
                  <span>Table</span>
                </button>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', paddingTop: '4px' }}>
              <span className="small muted">
                Showing {sortedAndFilteredCases.length} of {labCases.length} benchmark experiments
                {discipline ? ` in ${discipline}` : ''}
              </span>
              <span className="small muted">
                Page {activePage + 1} of {maxPage + 1}
              </span>
            </div>
          </div>

          {/* Grid View */}
          {viewMode === 'grid' ? (
            <div className="experiment-cards-grid">
              {paginatedCases.length === 0 ? (
                <div style={{ gridColumn: '1 / -1', textAlign: 'center', padding: '40px' }} className="muted">
                  No experiment cases match the search criteria.
                </div>
              ) : (
                paginatedCases.map((c) => (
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
                          {c.target} {c.unit === 'dimensionless' ? '' : c.unit} (±{c.tolerance}
                          {c.toleranceKind === 'percent' ? '%' : ''})
                        </span>
                      </div>
                      <div className="experiment-card-arrow">
                        <ChevronRight size={16} />
                      </div>
                    </div>
                  </Link>
                ))
              )}
            </div>
          ) : (
            /* Table View */
            <div className="section">
              <div className="table-wrap">
                <table className="catalog-table">
                  <thead>
                    <tr>
                      <th>Experiment</th>
                      <th>Discipline</th>
                      <th>Calculation / Formula</th>
                      <th>Synthetic Reference</th>
                      <th>Evidence Focus</th>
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
                            <div className="table-name" style={{ fontWeight: 600 }}>{c.title}</div>
                            <div className="mono small muted">{c.id}</div>
                          </td>
                          <td>
                            <Tag variant="default">{c.discipline}</Tag>
                          </td>
                          <td className="catalog-formula">
                            <MathFormula formula={c.formula} />
                          </td>
                          <td className="catalog-reference">
                            <strong>
                              {c.target} {c.unit === 'dimensionless' ? '' : c.unit}
                            </strong>
                            <span>
                              ±{c.tolerance}
                              {c.toleranceKind === 'percent'
                                ? '% relative'
                                : ' ' + (c.unit === 'dimensionless' ? '' : c.unit) + ' absolute'}
                            </span>
                          </td>
                          <td className="small muted" style={{ maxWidth: '300px' }}>
                            {c.note}
                          </td>
                          <td>
                            <Link
                              to={`/experiments/${c.id}`}
                              className="btn ghost catalog-open"
                              aria-label={'Open ' + c.title}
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
            </div>
          )}

          {/* Pagination Navigation */}
          {maxPage > 0 && (
            <div
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '8px',
                marginTop: '24px',
              }}
            >
              <button
                className="btn ghost"
                disabled={activePage === 0}
                onClick={() => setPage(Math.max(0, activePage - 1))}
                style={{ fontSize: '13px', padding: '6px 12px' }}
                aria-label="Previous page"
              >
                <ChevronLeft size={14} style={{ marginRight: '4px' }} />
                <span>Previous</span>
              </button>

              <span className="mono small" style={{ padding: '0 8px' }}>
                Page {activePage + 1} of {maxPage + 1}
              </span>

              <button
                className="btn ghost"
                disabled={activePage >= maxPage}
                onClick={() => setPage(Math.min(maxPage, activePage + 1))}
                style={{ fontSize: '13px', padding: '6px 12px' }}
                aria-label="Next page"
              >
                <span>Next</span>
                <ChevronRight size={14} style={{ marginLeft: '4px' }} />
              </button>
            </div>
          )}
        </>
      )}

      {/* Workspace Runs View */}
      {activeTab === 'workspace' && (
        <div className="section" style={{ padding: '20px' }}>
          <div className="section-head" style={{ marginBottom: '16px' }}>
            <div>
              <h2 style={{ margin: 0, fontSize: '16px', fontFamily: 'var(--serif)' }}>Saved Workspace Runs</h2>
              <p className="small muted" style={{ margin: '4px 0 0' }}>
                User-created experiment runs with persisted trials, local evidence items, and review records.
              </p>
            </div>
            <button className="btn primary" onClick={() => setIsNewRunOpen(true)}>
              <Plus size={14} />
              <span>New run</span>
            </button>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Run title</th>
                  <th>Protocol</th>
                  <th>Documentation</th>
                  <th>Evidence items</th>
                  <th>Findings</th>
                  <th>Status</th>
                  <th style={{ width: '80px' }}>Action</th>
                </tr>
              </thead>
              <tbody>
                {filteredRuns.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', padding: '32px' }} className="muted">
                      No workspace runs found. Click "New run" to start a custom experiment.
                    </td>
                  </tr>
                ) : (
                  filteredRuns.map((r) => {
                    const comp = calculateCompleteness(r.checks);
                    return (
                      <tr key={r.id} className="click" onClick={() => navigate(`/runs/${r.id}`)}>
                        <td>
                          <div className="table-name" style={{ fontWeight: 600 }}>{r.title}</div>
                          <div className="mono small muted">{r.id}</div>
                        </td>
                        <td>
                          <Tag variant="default">v{r.protocolVersion}</Tag>
                        </td>
                        <td className="mono">
                          {comp.done}/{comp.total} ({comp.percent}%)
                        </td>
                        <td className="mono">{r.evidence.length}</td>
                        <td className="mono">{r.findings?.length || 0}</td>
                        <td>
                          <Tag variant={r.status === 'Completed' ? 'ok' : 'default'}>{r.status}</Tag>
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
      )}

      {/* New Experiment Dialog */}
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

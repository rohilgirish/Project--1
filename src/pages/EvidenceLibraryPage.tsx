import React, { useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, X, Trash2, Filter } from 'lucide-react';
import { useWorkspace } from '../state/WorkspaceContext';
import { EvidenceCard } from '../components/evidence/EvidenceCard';
import { Dialog } from '../components/feedback/Dialog';
import { Tag } from '../components/feedback/Tag';
import { getDisciplineFilterOptions } from '../domain/models/types';

export const EvidenceLibraryPage: React.FC = () => {
  const { state, deleteEvidence, showToast } = useWorkspace();

  const [search, setSearch] = useState('');
  const [selectedRunId, setSelectedRunId] = useState('');
  const [selectedDiscipline, setSelectedDiscipline] = useState('');
  const [selectedType, setSelectedType] = useState<'all' | 'image' | 'text'>('all');
  const [itemToDelete, setItemToDelete] = useState<{ runId: string; evidenceId: string; name: string } | null>(null);

  // Aggregate all evidence across all runs with run and discipline metadata
  const allEvidence = useMemo(() => {
    return state.runs.flatMap((r) => {
      const proto = r.protocolSnapshot || state.protocols.find((p) => p.id === r.protocolId);
      const discipline = r.discipline || proto?.discipline || 'Physics';
      return r.evidence.map((e) => ({
        ...e,
        runId: r.id,
        runTitle: r.title,
        discipline,
        templateId: e.templateId || r.templateId,
      }));
    });
  }, [state.runs, state.protocols]);

  // All saved runs (including runs without evidence yet) and all 9 scientific disciplines
  const uniqueRuns = useMemo(() => {
    return state.runs.map((r) => ({
      id: r.id,
      title: r.title || r.id,
      count: r.evidence.length,
    }));
  }, [state.runs]);

  const documentedRunsCount = useMemo(() => {
    return state.runs.filter((r) => r.evidence.length > 0).length;
  }, [state.runs]);

  const uniqueDisciplines = useMemo(() => {
    return getDisciplineFilterOptions(allEvidence.map((e) => e.discipline));
  }, [allEvidence]);

  // Filtered evidence items
  const filteredEvidence = useMemo(() => {
    const q = search.trim().toLowerCase();
    return allEvidence.filter((item) => {
      if (selectedRunId && item.runId !== selectedRunId) return false;
      if (selectedDiscipline && item.discipline !== selectedDiscipline) return false;
      if (selectedType === 'image' && !item.type.startsWith('image/')) return false;
      if (selectedType === 'text' && !item.type.startsWith('text/')) return false;

      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.runId.toLowerCase().includes(q) ||
        (item.runTitle && item.runTitle.toLowerCase().includes(q)) ||
        (item.templateId && item.templateId.toLowerCase().includes(q)) ||
        (item.text && item.text.toLowerCase().includes(q)) ||
        item.discipline.toLowerCase().includes(q)
      );
    });
  }, [allEvidence, search, selectedRunId, selectedDiscipline, selectedType]);

  const imageCount = allEvidence.filter((e) => e.type.startsWith('image/')).length;
  const textCount = allEvidence.filter((e) => e.type.startsWith('text/')).length;

  const confirmDelete = () => {
    if (!itemToDelete) return;
    deleteEvidence(itemToDelete.runId, itemToDelete.evidenceId);
    showToast(`Deleted evidence: ${itemToDelete.name}`);
    setItemToDelete(null);
  };

  return (
    <div>
      <div className="page-head">
        <div className="page-head-titles">
          <div className="eyebrow">RESEARCH EVIDENCE INTEGRITY</div>
          <h1>Evidence Library</h1>
          <p>
            Browse, inspect, and verify supporting instrument photographs, calibration records, and bench observation notes.
          </p>
        </div>
      </div>

      {/* Summary Statistics Cards */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
          gap: '12px',
          marginBottom: '20px',
        }}
      >
        <div className="statcard">
          <div className="label">Total Records</div>
          <div className="num">{allEvidence.length}</div>
        </div>
        <div className="statcard">
          <div className="label">Photographs</div>
          <div className="num" style={{ color: 'var(--green-dark)' }}>{imageCount}</div>
        </div>
        <div className="statcard">
          <div className="label">Bench Notes</div>
          <div className="num">{textCount}</div>
        </div>
        <div className="statcard">
          <div className="label">Documented Runs</div>
          <div className="num">{documentedRunsCount}</div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div
        className="section"
        style={{
          padding: '16px',
          marginBottom: '20px',
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          alignItems: 'center',
          justifyContent: 'space-between',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flex: '1', minWidth: '240px' }}>
          <Search size={15} style={{ color: 'var(--muted)' }} />
          <input
            type="text"
            placeholder="Search by filename, note, run ID, or template..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{ width: '100%', fontSize: '13px' }}
          />
          {search && (
            <button
              onClick={() => setSearch('')}
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--muted)' }}
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
          <Filter size={14} style={{ color: 'var(--muted)' }} />

          {/* Type filter */}
          <select
            value={selectedType}
            onChange={(e) => setSelectedType(e.target.value as any)}
            style={{ fontSize: '13px', padding: '6px 10px', borderRadius: 'var(--radius)' }}
          >
            <option value="all">All Types ({allEvidence.length})</option>
            <option value="image">Photographs ({imageCount})</option>
            <option value="text">Notes & Text ({textCount})</option>
          </select>

          {/* Discipline filter */}
          {uniqueDisciplines.length > 0 && (
            <select
              value={selectedDiscipline}
              onChange={(e) => setSelectedDiscipline(e.target.value)}
              style={{ fontSize: '13px', padding: '6px 10px', borderRadius: 'var(--radius)' }}
            >
              <option value="">All Disciplines</option>
              {uniqueDisciplines.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          )}

          {/* Run filter */}
          {uniqueRuns.length > 0 && (
            <select
              value={selectedRunId}
              onChange={(e) => setSelectedRunId(e.target.value)}
              style={{ fontSize: '13px', padding: '6px 10px', borderRadius: 'var(--radius)' }}
            >
              <option value="">All Runs ({uniqueRuns.length})</option>
              {uniqueRuns.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.id}: {r.title.length > 25 ? r.title.slice(0, 25) + '…' : r.title} ({r.count})
                </option>
              ))}
            </select>
          )}
        </div>
      </div>

      {/* Grid of Evidence Cards */}
      {filteredEvidence.length === 0 ? (
        <div className="section" style={{ textAlign: 'center', padding: '48px 24px' }}>
          <p className="muted" style={{ margin: '0 0 12px' }}>
            {allEvidence.length === 0
              ? 'No experimental evidence items attached to any runs yet.'
              : 'No evidence matches the current filters.'}
          </p>
          <Link to="/experiments" className="btn primary">
            Explore experiments to attach evidence
          </Link>
        </div>
      ) : (
        <div className="evidence-grid">
          {filteredEvidence.map((item) => (
            <div
              key={`${item.runId}_${item.id}`}
              style={{
                display: 'flex',
                flexDirection: 'column',
                background: 'var(--surface)',
                border: '1px solid var(--line)',
                borderRadius: 'var(--radius-lg)',
                padding: '12px',
                gap: '8px',
              }}
            >
              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  paddingBottom: '6px',
                  borderBottom: '1px solid var(--line)',
                }}
              >
                <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                  <Link
                    to={item.templateId ? `/experiments/${item.templateId}` : `/runs/${item.runId}`}
                    className="small"
                    style={{ fontWeight: 600, color: 'var(--green-dark)' }}
                  >
                    {item.runId}
                  </Link>
                  <Tag variant="default">{item.discipline}</Tag>
                </div>

                <span className="mono small muted">{new Date(item.created).toLocaleDateString()}</span>
              </div>

              <EvidenceCard
                item={item}
                runId={item.runId}
                onDelete={() =>
                  setItemToDelete({
                    runId: item.runId,
                    evidenceId: item.id,
                    name: item.name,
                  })
                }
              />
            </div>
          ))}
        </div>
      )}

      {/* Delete Confirmation Modal */}
      <Dialog
        isOpen={Boolean(itemToDelete)}
        title="Delete evidence record"
        onClose={() => setItemToDelete(null)}
        footer={
          <>
            <button className="btn ghost" onClick={() => setItemToDelete(null)}>
              Cancel
            </button>
            <button className="btn danger" onClick={confirmDelete}>
              <Trash2 size={14} />
              <span>Delete permanently</span>
            </button>
          </>
        }
      >
        <p style={{ fontSize: '13px', lineHeight: 1.6 }}>
          Are you sure you want to permanently delete <strong>{itemToDelete?.name}</strong> from run{' '}
          <strong>{itemToDelete?.runId}</strong>?
        </p>
        <p className="small muted" style={{ marginTop: '8px' }}>
          This will update the experiment record and recalculate protocol documentation checks.
        </p>
      </Dialog>
    </div>
  );
};

import React from 'react';
import { Link } from 'react-router-dom';
import { useWorkspace } from '../state/WorkspaceContext';
import { EvidenceCard } from '../components/evidence/EvidenceCard';

export const EvidenceLibraryPage: React.FC = () => {
  const { state, deleteEvidence } = useWorkspace();

  // Aggregate all evidence across runs
  const allEvidence = state.runs.flatMap((r) =>
    r.evidence.map((e) => ({ ...e, runId: r.id, runTitle: r.title }))
  );

  return (
    <div>
      <div className="page-head">
        <div className="page-head-titles">
          <div className="eyebrow">RESEARCH RECORDS</div>
          <h1>Evidence Library</h1>
          <p>Inspect supporting observation notes, instrument photographs and trial documentation.</p>
        </div>
      </div>

      {allEvidence.length === 0 ? (
        <div className="section" style={{ textAlign: 'center', padding: '36px' }}>
          <p className="muted">No evidence records found across any experiments.</p>
        </div>
      ) : (
        <div className="evidence-grid">
          {allEvidence.map((item) => (
            <div key={`${item.runId}_${item.id}`} style={{ display: 'flex', flexDirection: 'column' }}>
              <div style={{ marginBottom: '4px' }}>
                <Link to={`/runs/${item.runId}`} className="small muted">
                  Run: {item.runId}
                </Link>
              </div>
              <EvidenceCard
                item={item}
                onDelete={() => deleteEvidence(item.runId, item.id)}
              />
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

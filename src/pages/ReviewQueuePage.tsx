import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useWorkspace } from '../state/WorkspaceContext';
import { Tag } from '../components/feedback/Tag';

export const ReviewQueuePage: React.FC = () => {
  const { state } = useWorkspace();
  const navigate = useNavigate();

  // Aggregate all checks that are failing across all runs
  const queueItems = state.runs.flatMap((r) =>
    r.checks
      .filter((c) => !c.ok)
      .map((c) => ({
        runId: r.id,
        runTitle: r.title,
        check: c,
      }))
  );

  return (
    <div>
      <div className="page-head">
        <div className="page-head-titles">
          <div className="eyebrow">QUALITY REVIEW</div>
          <h1>Review queue</h1>
          <p>Resolve documentation gaps before exporting an experiment report.</p>
        </div>
      </div>

      <div className="section">
        {queueItems.length === 0 ? (
          <div className="callout" style={{ background: 'var(--selected)', borderColor: 'var(--green)' }}>
            <p style={{ color: 'var(--green-dark)', fontWeight: 500 }}>
              Review queue is clear. All experimental runs meet their protocol requirements.
            </p>
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th style={{ width: '90px' }}>Experiment</th>
                  <th style={{ width: '80px' }}>Step</th>
                  <th>Finding & Requirement</th>
                  <th style={{ width: '130px' }}>Source</th>
                  <th style={{ width: '130px' }}>Status</th>
                  <th style={{ width: '70px' }}></th>
                </tr>
              </thead>
              <tbody>
                {queueItems.map((item, idx) => (
                  <tr key={`${item.runId}_${item.check.id}_${idx}`}>
                    <td>
                      <Link to={`/runs/${item.runId}`} className="mono" style={{ fontWeight: 600 }}>
                        {item.runId}
                      </Link>
                    </td>
                    <td>
                      <Tag variant="warn">{item.check.step}</Tag>
                    </td>
                    <td>
                      <div className="table-name">{item.check.title}</div>
                      <div className="small muted">{item.check.detail}</div>
                    </td>
                    <td>
                      <Tag variant="default">Rule-based</Tag>
                    </td>
                    <td>
                      <Tag variant="warn">Pending verification</Tag>
                    </td>
                    <td>
                      <button
                        className="btn ghost"
                        style={{ fontSize: '11px', padding: '3px 8px' }}
                        onClick={() => navigate(`/runs/${item.runId}`)}
                      >
                        Open
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

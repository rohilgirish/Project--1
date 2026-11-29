import React from 'react';
import { Finding } from '../../domain/models/types';
import { Tag } from '../feedback/Tag';

interface FindingCardProps {
  finding: Finding;
  onToggleReview?: () => void;
  onNavigateStep?: (stepId: string) => void;
}

export const FindingCard: React.FC<FindingCardProps> = ({
  finding,
  onToggleReview,
  onNavigateStep,
}) => {
  const isConfirmed = finding.status === 'Confirmed';

  return (
    <div className="finding">
      <div className="finding-title">
        <span>
          <span className="status-dot dot-warn" />
          {finding.title}
        </span>
        <Tag variant={isConfirmed ? 'ok' : 'warn'}>{finding.status}</Tag>
      </div>

      <p>{finding.detail}</p>

      <div className="btns" style={{ marginTop: '8px' }}>
        {onNavigateStep && (
          <button
            className="btn ghost"
            style={{ fontSize: '11px', padding: '3px 8px' }}
            onClick={() => onNavigateStep(finding.step)}
          >
            View step {finding.step}
          </button>
        )}

        {onToggleReview && (
          <button
            className="btn ghost"
            style={{ fontSize: '11px', padding: '3px 8px' }}
            onClick={onToggleReview}
          >
            {isConfirmed ? 'Reopen finding' : 'Acknowledge finding'}
          </button>
        )}
      </div>

      {finding.reviewNote && (
        <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--muted)', fontStyle: 'italic' }}>
          Note: {finding.reviewNote}
        </div>
      )}
    </div>
  );
};

import React, { useState } from 'react';
import { Finding } from '../../domain/models/types';
import { Tag } from '../feedback/Tag';
import {
  allowedReviewActions,
  ReviewAction,
  ReviewStatus,
  isOutstanding,
} from '../../features/review/reviewEngine';

interface FindingCardProps {
  finding: Finding;
  onToggleReview?: () => void;
  onApplyAction?: (action: ReviewAction, rationale: string, correctionRevisionId?: string) => void;
  onNavigateStep?: (stepId: string) => void;
}

export const FindingCard: React.FC<FindingCardProps> = ({
  finding,
  onToggleReview,
  onApplyAction,
  onNavigateStep,
}) => {
  const [isRationaleOpen, setIsRationaleOpen] = useState(false);
  const [selectedAction, setSelectedAction] = useState<ReviewAction | null>(null);
  const [rationale, setRationale] = useState('');

  const status = (finding.status || 'Open') as ReviewStatus;
  const actions = allowedReviewActions(status);
  const outstanding = isOutstanding(status);

  const handleActionClick = (action: ReviewAction) => {
    setSelectedAction(action);
    setRationale(
      action === 'confirm'
        ? 'Confirmed discrepancy following review of bench records'
        : action === 'dismiss'
        ? 'Dismissed after verifying observation context'
        : action === 'correct'
        ? 'Corrected observation verified against instrument log'
        : 'Reopened finding for further experimental verification'
    );
    setIsRationaleOpen(true);
  };

  const handleConfirmAction = () => {
    if (!selectedAction) return;
    const finalRationale = rationale.trim() || `${selectedAction} action executed by human reviewer`;
    if (onApplyAction) {
      onApplyAction(selectedAction, finalRationale);
    } else if (onToggleReview) {
      onToggleReview();
    }
    setIsRationaleOpen(false);
    setSelectedAction(null);
  };

  const statusVariant =
    status === 'Confirmed'
      ? 'ok'
      : status === 'Corrected'
      ? 'blue'
      : status === 'Dismissed'
      ? 'default'
      : 'warn';

  return (
    <div className="finding">
      <div className="finding-title">
        <span>
          <span className={`status-dot ${outstanding ? 'dot-warn' : 'dot-ok'}`} />
          {finding.title}
        </span>
        <Tag variant={statusVariant}>{finding.status}</Tag>
      </div>

      <p>{finding.detail}</p>

      <div className="btns" style={{ marginTop: '8px', flexWrap: 'wrap', gap: '4px' }}>
        {onNavigateStep && (
          <button
            className="btn ghost"
            style={{ fontSize: '11px', padding: '3px 8px' }}
            onClick={() => onNavigateStep(finding.step)}
          >
            View step {finding.step}
          </button>
        )}

        {onApplyAction
          ? actions.map((act) => (
              <button
                key={act}
                className="btn ghost"
                style={{ fontSize: '11px', padding: '3px 8px', textTransform: 'capitalize' }}
                onClick={() => handleActionClick(act)}
              >
                {act}
              </button>
            ))
          : onToggleReview && (
              <button
                className="btn ghost"
                style={{ fontSize: '11px', padding: '3px 8px' }}
                onClick={onToggleReview}
              >
                {status === 'Confirmed' ? 'Reopen finding' : 'Acknowledge finding'}
              </button>
            )}
      </div>

      {isRationaleOpen && (
        <div style={{ marginTop: '10px', padding: '8px', background: 'var(--paper)', borderRadius: 'var(--radius)', border: '1px solid var(--line)' }}>
          <label style={{ fontSize: '11px', fontWeight: 600, display: 'block', marginBottom: '4px' }}>
            Reviewer rationale for "{selectedAction}":
          </label>
          <input
            type="text"
            value={rationale}
            onChange={(e) => setRationale(e.target.value)}
            style={{ width: '100%', fontSize: '12px', padding: '4px 6px', marginBottom: '6px' }}
            placeholder="Document reason for review action..."
          />
          <div className="btns" style={{ justifyContent: 'flex-end', gap: '6px' }}>
            <button
              className="btn ghost"
              style={{ fontSize: '11px', padding: '2px 6px' }}
              onClick={() => setIsRationaleOpen(false)}
            >
              Cancel
            </button>
            <button
              className="btn primary"
              style={{ fontSize: '11px', padding: '2px 8px' }}
              onClick={handleConfirmAction}
            >
              Apply {selectedAction}
            </button>
          </div>
        </div>
      )}

      {finding.reviewNote && (
        <div style={{ marginTop: '8px', fontSize: '11px', color: 'var(--muted)', fontStyle: 'italic' }}>
          Review note: {finding.reviewNote}
        </div>
      )}
    </div>
  );
};

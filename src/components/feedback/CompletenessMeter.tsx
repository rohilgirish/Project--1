import React from 'react';
import { CompletenessResult } from '../../domain/validation/deterministicRules';

interface CompletenessMeterProps {
  completeness: CompletenessResult;
}

export const CompletenessMeter: React.FC<CompletenessMeterProps> = ({ completeness }) => {
  return (
    <div className="section" style={{ marginTop: '16px' }}>
      <div className="eyebrow" style={{ marginBottom: '6px' }}>
        DOCUMENTATION COMPLETENESS
      </div>
      <div style={{ fontFamily: 'var(--mono)', fontSize: '24px', fontWeight: 600 }}>
        {completeness.percent}%
      </div>
      <div className="progress">
        <div style={{ width: `${completeness.percent}%` }} />
      </div>
      <p className="small muted">
        {completeness.done} of {completeness.total} configured checks satisfied. Not a reproducibility score.
      </p>
      <p className="small muted" style={{ marginTop: '8px', fontSize: '11px' }}>
        Verification uses local deterministic rules only. No model output is simulated.
      </p>
    </div>
  );
};

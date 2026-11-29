import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileQuestion } from 'lucide-react';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="section" style={{ textAlign: 'center', padding: '60px 20px', maxWidth: '520px', margin: '40px auto' }}>
      <FileQuestion size={40} style={{ color: 'var(--muted)', margin: '0 auto 16px' }} />
      <h1>Page not found</h1>
      <p className="muted" style={{ margin: '10px 0 24px' }}>
        The requested URL path does not correspond to an existing LabTrace experimental workspace route.
      </p>
      <Link to="/overview" className="btn primary">
        <ArrowLeft size={14} />
        <span>Return to overview</span>
      </Link>
    </div>
  );
};

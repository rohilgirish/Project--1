import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Sparkles, Wifi } from 'lucide-react';
import { useWorkspace } from '../../state/WorkspaceContext';

interface TopbarProps {
  onToggleMenu: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onToggleMenu }) => {
  const location = useLocation();
  const { firebase } = useWorkspace();

  // Generate breadcrumbs from path
  const pathParts = location.pathname.split('/').filter(Boolean);
  const sectionName = pathParts[0]
    ? pathParts[0].charAt(0).toUpperCase() + pathParts[0].slice(1)
    : 'Workspace';

  return (
    <header className="topbar">
      <div style={{ display: 'flex', alignItems: 'center' }}>
        <button
          className="iconbtn mobile-menu"
          onClick={onToggleMenu}
          aria-label="Toggle navigation menu"
        >
          <Menu />
        </button>

        <div className="crumb">
          <Link to="/overview">Workspace</Link>
          <span>/</span>
          {pathParts.length === 0 ? (
            <strong>Overview</strong>
          ) : (
            <>
              <Link to={`/${pathParts[0]}`}>{sectionName}</Link>
              {pathParts[1] && (
                <>
                  <span>/</span>
                  <strong>{pathParts[1]}</strong>
                </>
              )}
            </>
          )}
        </div>
      </div>

      <div className="statusline">
        <span style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
          <Wifi size={13} />
          <span>Network available</span>
        </span>

        <Link to="/settings" className="status-pill" title="Inference Gateway Configuration">
          <Sparkles size={13} style={{ color: 'var(--muted)' }} />
          <span>
            {firebase.status === 'INITIALIZED' ? 'Firebase Cloud AI' : 'AI not connected'}
          </span>
        </Link>
      </div>
    </header>
  );
};

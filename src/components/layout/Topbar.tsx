import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Menu, Sparkles, Wifi, WifiOff } from 'lucide-react';
import { useWorkspace } from '../../state/WorkspaceContext';

interface TopbarProps {
  onToggleMenu: () => void;
}

export const Topbar: React.FC<TopbarProps> = ({ onToggleMenu }) => {
  const location = useLocation();
  const { firebase } = useWorkspace();
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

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
        <span
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            color: isOnline ? 'inherit' : 'var(--danger, #a33d37)',
          }}
          title={isOnline ? 'Network connection active' : 'Network offline — working locally in IndexedDB'}
        >
          {isOnline ? <Wifi size={13} /> : <WifiOff size={13} />}
          <span>{isOnline ? 'Online' : 'Offline'}</span>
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

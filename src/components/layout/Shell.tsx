import React, { useState } from 'react';
import { Outlet } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Topbar } from './Topbar';
import { Footer } from './Footer';
import { useWorkspace } from '../../state/WorkspaceContext';

export const Shell: React.FC = () => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const { toastMessage } = useWorkspace();

  return (
    <div className="shell">
      <Sidebar isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />

      <div className="main-column">
        <Topbar onToggleMenu={() => setMobileMenuOpen(!mobileMenuOpen)} />

        <main id="main" className="main">
          <Outlet />
          <Footer />
        </main>
      </div>

      {toastMessage && (
        <div id="toast" className="toast" role="status" aria-live="polite">
          {toastMessage}
        </div>
      )}
    </div>
  );
};

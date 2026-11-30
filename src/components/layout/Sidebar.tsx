import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FileCode2,
  FlaskConical,
  Paperclip,
  CheckSquare,
  GitCompare,
  FileText,
  Settings as SettingsIcon,
  FlaskRound as FlaskIcon,
} from 'lucide-react';

interface SidebarProps {
  isOpen: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ isOpen, onClose }) => {
  const navItems = [
    { to: '/overview', label: 'Overview', icon: LayoutDashboard },
    { to: '/protocols', label: 'Protocols', icon: FileCode2 },
    { to: '/experiments', label: 'Experiments', icon: FlaskConical },
    { to: '/lab-catalog', label: 'Training experiments', icon: FlaskConical },
    { to: '/evidence', label: 'Evidence library', icon: Paperclip },
    { to: '/review', label: 'Review queue', icon: CheckSquare },
    { to: '/compare', label: 'Compare runs', icon: GitCompare },
    { to: '/reports', label: 'Reports', icon: FileText },
    { to: '/settings', label: 'Settings', icon: SettingsIcon },
  ];

  return (
    <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
      <div className="brand">
        <FlaskIcon />
        <div>
          <div className="brand-text">labtrace.</div>
          <small>EXPERIMENTAL INTEGRITY</small>
        </div>
      </div>

      <div className="nav-label">Research workspace</div>

      <nav className="nav" aria-label="Main navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={onClose}
              className={({ isActive }) => (isActive ? 'active' : '')}
            >
              <Icon />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="sidebar-foot">
        <span className="status-dot"></span>
        <span>Local workspace</span>
        <br />
        <span>Production v2.0 · React 19</span>
      </div>
    </aside>
  );
};

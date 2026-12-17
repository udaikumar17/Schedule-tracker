import {
  CalendarCheck2,
  CalendarPlus,
  History,
  LayoutDashboard,
  Settings,
  X,
} from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { APP_NAME, APP_TAGLINE } from '../utils/backupHelpers.js';

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/planner', label: 'Daily Planner', icon: CalendarPlus },
  { to: '/review', label: 'Daily Review', icon: CalendarCheck2 },
  { to: '/history', label: 'History', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ isOpen, onClose, userEmail }) {
  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
        aria-hidden="true"
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`} aria-label="Main Navigation">
        <div className="sidebar-brand">
          <div className="sidebar-brand-icon" aria-hidden="true">
            <img src="/assets/logo.svg" alt="" width="24" height="24" />
          </div>
          <div style={{ minWidth: 0, flex: 1 }}>
            <div className="sidebar-brand-title">{APP_NAME}</div>
            <div className="sidebar-brand-tagline">{APP_TAGLINE}</div>
          </div>
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={onClose}
            aria-label="Close navigation menu"
            style={{ width: 30, height: 30 }}
          >
            <X size={16} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              onClick={onClose}
              className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
            >
              <Icon size={18} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          {userEmail && (
            <div className="sidebar-user" title={userEmail}>
              Signed in as {userEmail}
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

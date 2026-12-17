import { Calendar, Menu } from 'lucide-react';
import { APP_NAME } from '../utils/backupHelpers.js';
import { formatDisplayDate, getGreetingIST, getTodayIST } from '../utils/dateHelpers.js';

export default function Header({ title, subtitle, onMenuToggle }) {
  const todayStr = getTodayIST();
  const formattedToday = formatDisplayDate(todayStr);
  const greeting = getGreetingIST();

  return (
    <header className="app-header">
      <div className="app-header-inner">
        <div className="header-left">
          <button
            type="button"
            className="mobile-menu-btn"
            onClick={onMenuToggle}
            aria-label="Open navigation menu"
          >
            <Menu size={18} />
          </button>
          <div style={{ minWidth: 0 }}>
            <div className="header-greeting">
              {greeting} · {APP_NAME}
            </div>
            <h1 className="header-title">{title}</h1>
            {subtitle && <div className="header-subtitle">{subtitle}</div>}
          </div>
        </div>

        <div className="header-right">
          <div className="date-pill" title="Current date in Asia/Kolkata (IST)">
            <Calendar size={14} />
            <span>{formattedToday}</span>
            <span style={{ color: 'var(--text-muted)' }}>IST</span>
          </div>
        </div>
      </div>
    </header>
  );
}

import { Loader2 } from 'lucide-react';
import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import Header from './components/Header.jsx';
import Sidebar from './components/Sidebar.jsx';
import { useAuth } from './hooks/useAuth.js';
import DailyReview from './pages/DailyReview.jsx';
import Dashboard from './pages/Dashboard.jsx';
import History from './pages/History.jsx';
import Login from './pages/Login.jsx';
import Planner from './pages/Planner.jsx';
import Settings from './pages/Settings.jsx';

const ROUTE_META = {
  '/': {
    title: 'Dashboard',
    subtitle: 'Monitor daily execution, review tasks, and track 30-day consistency.',
  },
  '/planner': {
    title: 'Daily Planner',
    subtitle: 'Prepare upcoming schedules without distraction.',
  },
  '/review': {
    title: 'Daily Review',
    subtitle: 'Account for every pending task before closing out the day.',
  },
  '/history': {
    title: 'History',
    subtitle: 'Browse previous 30 calendar days and weekly execution summaries.',
  },
  '/settings': {
    title: 'Settings',
    subtitle: 'Connection diagnostics, JSON backup & restore, and account controls.',
  },
};

function ProtectedShell({ user, onSignOut }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const location = useLocation();
  const meta = ROUTE_META[location.pathname] || ROUTE_META['/'];

  return (
    <div className="app-shell">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        userEmail={user?.email}
      />

      <div className="app-main">
        <Header
          title={meta.title}
          subtitle={meta.subtitle}
          onMenuToggle={() => setSidebarOpen((open) => !open)}
        />
        <main className="app-content">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/planner" element={<Planner />} />
            <Route path="/review" element={<DailyReview />} />
            <Route path="/history" element={<History />} />
            <Route path="/settings" element={<Settings user={user} onSignOut={onSignOut} />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
}

export default function App() {
  const { user, loading, authError, isConfigured, signIn, signUp, signOut } = useAuth();

  if (loading) {
    return (
      <div className="auth-screen">
        <div className="loading-state">
          <Loader2 size={28} className="spin" />
          <span>Verifying secure session...</span>
        </div>
      </div>
    );
  }

  return (
    <BrowserRouter>
      {!user ? (
        <Routes>
          <Route
            path="*"
            element={
              <Login
                isConfigured={isConfigured}
                authError={authError}
                onSignIn={signIn}
                onSignUp={signUp}
              />
            }
          />
        </Routes>
      ) : (
        <ProtectedShell user={user} onSignOut={signOut} />
      )}
    </BrowserRouter>
  );
}

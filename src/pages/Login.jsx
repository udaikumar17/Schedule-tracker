import { AlertCircle, KeyRound, Lock, Mail, ShieldCheck } from 'lucide-react';
import { useState } from 'react';
import { APP_NAME, APP_TAGLINE } from '../utils/backupHelpers.js';

export default function Login({ isConfigured, authError, onSignIn, onSignUp }) {
  const [mode, setMode] = useState('signin'); // 'signin' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [localError, setLocalError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setLocalError('');
    setInfoMessage('');

    const trimmedEmail = email.trim();
    if (!trimmedEmail || !password) {
      setLocalError('Please enter both email and password.');
      return;
    }
    if (mode === 'signup' && password.length < 8) {
      setLocalError('Password must be at least 8 characters long.');
      return;
    }

    setSubmitting(true);
    try {
      if (mode === 'signin') {
        await onSignIn(trimmedEmail, password);
      } else {
        const res = await onSignUp(trimmedEmail, password);
        if (!res?.session) {
          setInfoMessage(
            'Account created. Check your inbox to confirm your email address, then sign in.'
          );
          setMode('signin');
        }
      }
    } catch (err) {
      setLocalError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="auth-screen">
      <div className="auth-card">
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div className="sidebar-brand-icon">
            <img src="/assets/logo.svg" alt="" width="24" height="24" />
          </div>
          <div>
            <h1 style={{ margin: 0, fontSize: '1.2rem', fontWeight: 700 }}>{APP_NAME}</h1>
            <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>{APP_TAGLINE}</div>
          </div>
        </div>

        {!isConfigured ? (
          <div className="banner banner-error" role="alert">
            <div className="banner-content">
              <AlertCircle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
              <div>
                <strong>Supabase environment variables are missing.</strong>
                <p style={{ margin: '6px 0 0', fontSize: '0.82rem' }}>
                  Copy <code>.env.example</code> to <code>.env</code>, add{' '}
                  <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_PUBLISHABLE_KEY</code>,
                  apply the SQL migrations in <code>supabase/migrations/</code>, and restart the
                  dev server.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <>
            <div className="tab-group" role="tablist" aria-label="Authentication mode">
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signin'}
                className={`tab-btn ${mode === 'signin' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => {
                  setMode('signin');
                  setLocalError('');
                }}
              >
                Sign In
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={mode === 'signup'}
                className={`tab-btn ${mode === 'signup' ? 'active' : ''}`}
                style={{ flex: 1 }}
                onClick={() => {
                  setMode('signup');
                  setLocalError('');
                }}
              >
                Create Owner Account
              </button>
            </div>

            <form onSubmit={handleSubmit} className="task-form" noValidate>
              <div className="field-group">
                <label className="field-label" htmlFor="auth-email">
                  Email address
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="auth-email"
                    className="input"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@example.com"
                    disabled={submitting}
                    style={{ paddingLeft: 36 }}
                  />
                  <Mail
                    size={15}
                    style={{
                      position: 'absolute',
                      left: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                    }}
                  />
                </div>
              </div>

              <div className="field-group">
                <label className="field-label" htmlFor="auth-password">
                  Password
                </label>
                <div style={{ position: 'relative' }}>
                  <input
                    id="auth-password"
                    className="input"
                    type="password"
                    autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    disabled={submitting}
                    style={{ paddingLeft: 36 }}
                  />
                  <Lock
                    size={15}
                    style={{
                      position: 'absolute',
                      left: 12,
                      top: '50%',
                      transform: 'translateY(-50%)',
                      color: 'var(--text-muted)',
                    }}
                  />
                </div>
              </div>

              {(localError || authError) && (
                <div className="banner banner-error" role="alert">
                  <div className="banner-content">
                    <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                    <span>{localError || authError}</span>
                  </div>
                </div>
              )}

              {infoMessage && (
                <div className="banner banner-success" role="status">
                  <span>{infoMessage}</span>
                </div>
              )}

              <button type="submit" className="btn btn-primary" disabled={submitting}>
                <KeyRound size={16} />
                {submitting
                  ? mode === 'signin'
                    ? 'Signing in...'
                    : 'Creating account...'
                  : mode === 'signin'
                    ? 'Sign In to Tracker'
                    : 'Create Private Account'}
              </button>
            </form>

            <div
              style={{
                display: 'flex',
                alignItems: 'flex-start',
                gap: 8,
                fontSize: '0.78rem',
                color: 'var(--text-muted)',
                borderTop: '1px solid var(--border-subtle)',
                paddingTop: 14,
              }}
            >
              <ShieldCheck size={15} style={{ flexShrink: 0, marginTop: 2, color: 'var(--status-green)' }} />
              <span>
                Single-user RLS enabled. After creating your private account, disable public sign-ups
                in Supabase Auth settings to lock access strictly to you.
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

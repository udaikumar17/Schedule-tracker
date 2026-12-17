import {
  AlertCircle,
  CheckCircle2,
  Database,
  Download,
  LogOut,
  RefreshCw,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import {
  getAllExportableData,
  restoreBackupData,
} from '../services/historyService.js';
import { checkDatabaseConnection } from '../services/settingsService.js';
import {
  APP_NAME,
  APP_TAGLINE,
  APP_VERSION,
  RETENTION_DAYS,
  buildBackupPayload,
  validateBackupPayload,
} from '../utils/backupHelpers.js';
import { APP_TIMEZONE, getTodayIST } from '../utils/dateHelpers.js';

export default function Settings({ user, onSignOut }) {
  const fileInputRef = useRef(null);

  const [dbStatus, setDbStatus] = useState({
    checking: true,
    connected: false,
    latencyMs: null,
    error: null,
  });

  const [exporting, setExporting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [error, setError] = useState('');

  const [pendingRestore, setPendingRestore] = useState(null);

  const verifyConnection = useCallback(async () => {
    setDbStatus((prev) => ({ ...prev, checking: true }));
    const res = await checkDatabaseConnection();
    setDbStatus({
      checking: false,
      connected: res.connected,
      latencyMs: res.latencyMs,
      error: res.error,
    });
  }, []);

  useEffect(() => {
    verifyConnection();
  }, [verifyConnection]);

  async function handleExportJson() {
    setExporting(true);
    setError('');
    setFeedback('');
    try {
      const exportData = await getAllExportableData();
      const payload = buildBackupPayload(exportData);
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.download = `daily-schedule-backup-${getTodayIST()}.json`;
      document.body.appendChild(anchor);
      anchor.click();
      anchor.remove();
      URL.revokeObjectURL(url);

      setFeedback(
        `Exported ${exportData.schedules.length} schedule(s), ${exportData.tasks.length} task(s), and ${exportData.settings.length} setting(s).`
      );
    } catch (err) {
      setError(err.message || 'Failed to export backup JSON.');
    } finally {
      setExporting(false);
    }
  }

  async function handleFileSelected(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError('');
    setFeedback('');

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const validation = validateBackupPayload(parsed);

      if (!validation.valid) {
        setError(validation.errors.slice(0, 3).join(' '));
        return;
      }

      setPendingRestore({
        fileName: file.name,
        exportedAt: parsed.exportedAt || null,
        version: parsed.version || 'Unknown',
        normalized: validation.normalized,
      });
    } catch (err) {
      setError(err.message ? `Invalid JSON file: ${err.message}` : 'Unable to read JSON file.');
    }
  }

  async function confirmRestore() {
    if (!pendingRestore) return;
    setRestoring(true);
    setError('');
    setFeedback('');
    try {
      const summary = await restoreBackupData(pendingRestore.normalized);
      setPendingRestore(null);
      setFeedback(
        `Restore complete: ${summary.schedulesCreated} schedule(s) added (${summary.schedulesSkipped} existing preserved), ${summary.tasksInserted} task(s) restored (${summary.tasksSkipped} duplicates skipped).`
      );
    } catch (err) {
      setError(err.message || 'Failed to restore backup data.');
    } finally {
      setRestoring(false);
    }
  }

  async function handleSignOutClick() {
    setSigningOut(true);
    setError('');
    try {
      await onSignOut();
    } catch (err) {
      setError(err.message || 'Failed to sign out.');
      setSigningOut(false);
    }
  }

  return (
    <>
      {feedback && (
        <div className="banner banner-success" role="status">
          <span>{feedback}</span>
        </div>
      )}

      {error && (
        <div className="banner banner-error" role="alert">
          <div className="banner-content">
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
        </div>
      )}

      <div className="settings-grid">
        {/* Application Information */}
        <section className="card" aria-label="Application information">
          <div className="section-header">
            <h2 className="section-title">Application Information</h2>
          </div>
          <div className="kv-list">
            <div className="kv-row">
              <span className="kv-key">Application</span>
              <span className="kv-val">{APP_NAME}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Tagline</span>
              <span className="kv-val">{APP_TAGLINE}</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Version</span>
              <span className="kv-val" style={{ fontFamily: 'var(--font-mono)' }}>
                v{APP_VERSION}
              </span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Day Boundary Timezone</span>
              <span className="kv-val">{APP_TIMEZONE} (IST)</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Authenticated Owner</span>
              <span className="kv-val">{user?.email || 'Authenticated user'}</span>
            </div>
          </div>

          <div style={{ marginTop: 18, display: 'flex', justifyContent: 'flex-end' }}>
            <button
              type="button"
              className="btn btn-danger btn-sm"
              onClick={handleSignOutClick}
              disabled={signingOut}
            >
              <LogOut size={14} /> {signingOut ? 'Signing out...' : 'Sign Out'}
            </button>
          </div>
        </section>

        {/* Database Connection Status */}
        <section className="card" aria-label="Database connection status">
          <div className="section-header">
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <Database size={17} color="var(--accent-blue)" />
              <h2 className="section-title">Supabase Connection</h2>
            </div>
            <button
              type="button"
              className="btn btn-sm"
              onClick={verifyConnection}
              disabled={dbStatus.checking}
            >
              <RefreshCw size={13} className={dbStatus.checking ? 'spin' : ''} /> Re-check
            </button>
          </div>

          <div className="kv-list">
            <div className="kv-row">
              <span className="kv-key">Storage Engine</span>
              <span className="kv-val">Supabase PostgreSQL (Single Source of Truth)</span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Connection Status</span>
              <span className="kv-val">
                {dbStatus.checking ? (
                  'Checking...'
                ) : dbStatus.connected ? (
                  <span className="status-badge completed">
                    <CheckCircle2 size={12} /> Connected
                  </span>
                ) : (
                  <span className="status-badge missed">
                    <AlertCircle size={12} /> Unavailable
                  </span>
                )}
              </span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Response Latency</span>
              <span className="kv-val" style={{ fontFamily: 'var(--font-mono)' }}>
                {dbStatus.latencyMs !== null ? `${dbStatus.latencyMs} ms` : '—'}
              </span>
            </div>
            <div className="kv-row">
              <span className="kv-key">Task Deletion Policy</span>
              <span className="kv-val" style={{ color: 'var(--status-green)' }}>
                Locked (DB + UI Enforced)
              </span>
            </div>
          </div>

          {dbStatus.error && (
            <div className="banner banner-error" style={{ marginTop: 14 }} role="alert">
              <span>{dbStatus.error}</span>
            </div>
          )}
        </section>
      </div>

      {/* Backup & Restore */}
      <section className="card" aria-label="Data Backup and Restore">
        <div className="section-header">
          <div>
            <h2 className="section-title">Data Backup &amp; Restore</h2>
            <p className="section-subtitle">
              Export all schedules, tasks, and settings as JSON, or restore from a validated backup
              without deleting or overwriting existing records.
            </p>
          </div>
        </div>

        <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleExportJson}
            disabled={exporting}
          >
            <Download size={16} /> {exporting ? 'Preparing Export...' : 'Export Backup JSON'}
          </button>

          <input
            ref={fileInputRef}
            type="file"
            accept="application/json,.json"
            onChange={handleFileSelected}
            style={{ display: 'none' }}
          />
          <button
            type="button"
            className="btn"
            onClick={() => fileInputRef.current?.click()}
            disabled={restoring}
          >
            <Upload size={16} /> Select Backup JSON to Restore
          </button>
        </div>
      </section>

      {/* Retention Policy Explanation */}
      <section className="card" aria-label="Data Retention Policy">
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
          <ShieldCheck size={20} color="var(--status-green)" style={{ flexShrink: 0, marginTop: 2 }} />
          <div>
            <h2 className="section-title">{RETENTION_DAYS}-Day Retention Policy</h2>
            <p className="section-subtitle" style={{ marginTop: 6, lineHeight: 1.6 }}>
              Daily Schedule Tracker preserves the most recent {RETENTION_DAYS} calendar days of
              schedules and task history for your 30-day contribution heatmap and History view. Today
              and future schedules are never removed by retention cleanup, and individual tasks can
              never be deleted through the application. Controlled cleanup of expired records older
              than {RETENTION_DAYS} days can only be initiated intentionally from the History page.
            </p>
          </div>
        </div>
      </section>

      {/* Restore Confirmation Modal */}
      {pendingRestore && (
        <div className="modal-overlay" role="dialog" aria-modal="true" aria-labelledby="restore-modal-title">
          <div className="modal-card">
            <h2 id="restore-modal-title" className="section-title">
              Confirm Safe Backup Restore
            </h2>
            <p className="section-subtitle" style={{ lineHeight: 1.55 }}>
              File <strong>{pendingRestore.fileName}</strong> passed validation. Existing tasks and
              schedules will be preserved and duplicates will be skipped.
            </p>

            <div className="kv-list">
              <div className="kv-row">
                <span className="kv-key">Backup Version</span>
                <span className="kv-val">{pendingRestore.version}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Schedules in File</span>
                <span className="kv-val">{pendingRestore.normalized.schedules.length}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Tasks in File</span>
                <span className="kv-val">{pendingRestore.normalized.tasks.length}</span>
              </div>
              <div className="kv-row">
                <span className="kv-key">Settings in File</span>
                <span className="kv-val">{pendingRestore.normalized.settings.length}</span>
              </div>
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10 }}>
              <button
                type="button"
                className="btn btn-ghost"
                onClick={() => setPendingRestore(null)}
                disabled={restoring}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn btn-primary"
                onClick={confirmRestore}
                disabled={restoring}
              >
                {restoring ? 'Restoring...' : 'Confirm & Restore'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

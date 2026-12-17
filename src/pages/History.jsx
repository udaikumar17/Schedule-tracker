import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  RefreshCw,
  ShieldAlert,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import EmptyState from '../components/EmptyState.jsx';
import TaskCard from '../components/TaskCard.jsx';
import {
  getHistoryWindow,
  runControlledRetentionCleanup,
} from '../services/historyService.js';
import { RETENTION_DAYS } from '../utils/backupHelpers.js';
import {
  formatDisplayDate,
  formatShortDate,
  getPastDateStrings,
  getTodayIST,
} from '../utils/dateHelpers.js';
import { calculateTaskStats, calculateWeeklySummaries } from '../utils/progressHelpers.js';

export default function History() {
  const todayStr = getTodayIST();
  const dateList = useMemo(
    () => getPastDateStrings(RETENTION_DAYS, todayStr).slice().reverse(),
    [todayStr]
  );

  const [activeTab, setActiveTab] = useState('daily'); // 'daily' | 'weekly'
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [historyState, setHistoryState] = useState({
    schedules: [],
    tasks: [],
    tasksByScheduleId: {},
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cleanupLoading, setCleanupLoading] = useState(false);
  const [cleanupMessage, setCleanupMessage] = useState('');

  const loadHistory = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getHistoryWindow(RETENTION_DAYS, todayStr);
      setHistoryState({
        schedules: data.schedules,
        tasks: data.tasks,
        tasksByScheduleId: data.tasksByScheduleId,
      });
    } catch (err) {
      setError(err.message || 'Unable to load 30-day history.');
    } finally {
      setLoading(false);
    }
  }, [todayStr]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const scheduleByDate = useMemo(() => {
    const map = new Map();
    for (const s of historyState.schedules) {
      map.set(s.schedule_date, s);
    }
    return map;
  }, [historyState.schedules]);

  const selectedSchedule = scheduleByDate.get(selectedDate) || null;
  const selectedTasks = selectedSchedule
    ? historyState.tasksByScheduleId[selectedSchedule.id] || []
    : [];
  const selectedStats = calculateTaskStats(selectedTasks);

  const weeklySummaries = useMemo(
    () => calculateWeeklySummaries(historyState.schedules, historyState.tasksByScheduleId),
    [historyState.schedules, historyState.tasksByScheduleId]
  );

  const selectedIdx = dateList.indexOf(selectedDate);

  function goPreviousDay() {
    if (selectedIdx < dateList.length - 1) {
      setSelectedDate(dateList[selectedIdx + 1]);
    }
  }

  function goNextDay() {
    if (selectedIdx > 0) {
      setSelectedDate(dateList[selectedIdx - 1]);
    }
  }

  async function handleControlledCleanup() {
    setCleanupLoading(true);
    setCleanupMessage('');
    setError(null);
    try {
      const result = await runControlledRetentionCleanup(RETENTION_DAYS, todayStr);
      const removedSchedules = result?.deleted_schedules ?? 0;
      const removedTasks = result?.deleted_tasks ?? 0;
      setCleanupMessage(
        removedSchedules === 0 && removedTasks === 0
          ? `No expired records older than ${RETENTION_DAYS} days were found.`
          : `Archived ${removedSchedules} expired schedule(s) and ${removedTasks} task(s) older than ${result.cutoff_date}.`
      );
      await loadHistory();
    } catch (err) {
      setError(err.message || 'Retention cleanup failed.');
    } finally {
      setCleanupLoading(false);
    }
  }

  return (
    <>
      <div className="card">
        <div className="toolbar-row">
          <div>
            <h2 className="section-title">30-Day History &amp; Summaries</h2>
            <p className="section-subtitle">
              Inspect daily and weekly execution records across the most recent {RETENTION_DAYS}{' '}
              calendar days.
            </p>
          </div>

          <div className="tab-group" role="tablist" aria-label="History view mode">
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'daily'}
              className={`tab-btn ${activeTab === 'daily' ? 'active' : ''}`}
              onClick={() => setActiveTab('daily')}
            >
              Daily History
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={activeTab === 'weekly'}
              className={`tab-btn ${activeTab === 'weekly' ? 'active' : ''}`}
              onClick={() => setActiveTab('weekly')}
            >
              Weekly Summaries ({weeklySummaries.length})
            </button>
          </div>
        </div>
      </div>

      {cleanupMessage && (
        <div className="banner banner-success" role="status">
          <span>{cleanupMessage}</span>
        </div>
      )}

      {error && (
        <div className="banner banner-error" role="alert">
          <div className="banner-content">
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error}</span>
          </div>
          <button type="button" className="btn btn-sm" onClick={loadHistory}>
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      )}

      {loading ? (
        <div className="card loading-state">
          <Loader2 size={24} className="spin" />
          <span>Loading 30-day history from Supabase...</span>
        </div>
      ) : activeTab === 'daily' ? (
        <div className="history-grid">
          <aside className="card" aria-label="30-day calendar navigation">
            <div className="section-header">
              <h3 className="section-title">Last {RETENTION_DAYS} Days</h3>
            </div>
            <div className="history-days-list">
              {dateList.map((dateStr) => {
                const sched = scheduleByDate.get(dateStr);
                const dayTasks = sched ? historyState.tasksByScheduleId[sched.id] || [] : [];
                const stats = calculateTaskStats(dayTasks);
                const isSelected = dateStr === selectedDate;

                return (
                  <button
                    key={dateStr}
                    type="button"
                    className={`history-day-item ${isSelected ? 'active' : ''}`}
                    onClick={() => setSelectedDate(dateStr)}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: '0.88rem' }}>
                        {formatShortDate(dateStr)}
                        {dateStr === todayStr ? ' (Today)' : ''}
                      </div>
                      <div style={{ fontSize: '0.76rem', color: 'var(--text-muted)' }}>
                        {sched
                          ? `${stats.completed}/${stats.total} completed`
                          : 'No schedule'}
                      </div>
                    </div>
                    <span
                      className={`status-badge ${
                        !sched || stats.total === 0
                          ? 'pending'
                          : stats.completionPercentage === 100
                            ? 'completed'
                            : stats.missed > 0 && stats.completed === 0
                              ? 'missed'
                              : 'pending'
                      }`}
                    >
                      {sched && stats.total > 0 ? `${stats.completionPercentage}%` : '—'}
                    </span>
                  </button>
                );
              })}
            </div>
          </aside>

          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div className="card">
              <div className="section-header">
                <div>
                  <h3 className="section-title">{formatDisplayDate(selectedDate)}</h3>
                  <p className="section-subtitle">
                    {selectedSchedule
                      ? selectedSchedule.review_completed
                        ? 'Daily review completed'
                        : 'Schedule recorded'
                      : 'No schedule created for this date'}
                  </p>
                </div>

                <div style={{ display: 'flex', gap: 6 }}>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={goPreviousDay}
                    disabled={selectedIdx >= dateList.length - 1}
                    aria-label="Older day"
                  >
                    <ChevronLeft size={14} /> Older
                  </button>
                  <button
                    type="button"
                    className="btn btn-sm"
                    onClick={goNextDay}
                    disabled={selectedIdx <= 0}
                    aria-label="Newer day"
                  >
                    Newer <ChevronRight size={14} />
                  </button>
                </div>
              </div>

              <div className="summary-bar">
                <div className="summary-metric">
                  <div className="summary-metric-label">Total</div>
                  <div className="summary-metric-value">{selectedStats.total}</div>
                </div>
                <div className="summary-metric">
                  <div className="summary-metric-label">Completed</div>
                  <div className="summary-metric-value" style={{ color: 'var(--status-green)' }}>
                    {selectedStats.completed}
                  </div>
                </div>
                <div className="summary-metric">
                  <div className="summary-metric-label">Missed</div>
                  <div className="summary-metric-value" style={{ color: 'var(--status-red)' }}>
                    {selectedStats.missed}
                  </div>
                </div>
                <div className="summary-metric">
                  <div className="summary-metric-label">Pending</div>
                  <div className="summary-metric-value" style={{ color: 'var(--status-grey)' }}>
                    {selectedStats.pending}
                  </div>
                </div>
                <div className="summary-metric">
                  <div className="summary-metric-label">Completion</div>
                  <div className="summary-metric-value" style={{ color: '#60a5fa' }}>
                    {selectedStats.completionPercentage}%
                  </div>
                </div>
              </div>
            </div>

            {selectedTasks.length === 0 ? (
              <EmptyState
                title={`No tasks recorded for ${formatDisplayDate(selectedDate)}`}
                description="Historical records are read-only and preserved for 30 calendar days."
              />
            ) : (
              <div className="task-list">
                {selectedTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    allowEdit={false}
                    allowToggleComplete={false}
                  />
                ))}
              </div>
            )}
          </div>
        </div>
      ) : (
        <section className="card" aria-label="Weekly summaries">
          <div className="section-header">
            <div>
              <h3 className="section-title">Weekly Performance Breakdown</h3>
              <p className="section-subtitle">
                Aggregated across the 30-day retention window (Monday to Sunday).
              </p>
            </div>
          </div>

          {weeklySummaries.length === 0 ? (
            <EmptyState
              title="No weekly summaries yet"
              description="Create daily schedules in the Daily Planner to build weekly consistency metrics."
            />
          ) : (
            <div className="weekly-grid">
              {weeklySummaries.map((week) => (
                <article key={week.weekStart} className="weekly-card">
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <strong style={{ fontSize: '0.9rem' }}>
                      {formatShortDate(week.weekStart)} – {formatShortDate(week.weekEnd)}
                    </strong>
                    <span className="status-badge completed">{week.completionPercentage}%</span>
                  </div>
                  <div style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {week.daysScheduled} scheduled days · {week.reviewedDays} reviewed
                  </div>
                  <div className="kv-list" style={{ marginTop: 4 }}>
                    <div className="kv-row">
                      <span className="kv-key">Total tasks</span>
                      <span className="kv-val">{week.total}</span>
                    </div>
                    <div className="kv-row">
                      <span className="kv-key">Completed</span>
                      <span className="kv-val" style={{ color: 'var(--status-green)' }}>
                        {week.completed}
                      </span>
                    </div>
                    <div className="kv-row">
                      <span className="kv-key">Missed</span>
                      <span className="kv-val" style={{ color: 'var(--status-red)' }}>
                        {week.missed}
                      </span>
                    </div>
                    <div className="kv-row">
                      <span className="kv-key">Pending</span>
                      <span className="kv-val">{week.pending}</span>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>
      )}

      <div className="card">
        <div className="toolbar-row">
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <ShieldAlert size={18} color="var(--accent-blue)" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <h3 className="section-title">Controlled 30-Day Retention Policy</h3>
              <p className="section-subtitle">
                Records within the last {RETENTION_DAYS} days, today, and future planned schedules
                are always preserved. Only schedules strictly older than {RETENTION_DAYS} days are
                eligible for controlled cleanup.
              </p>
            </div>
          </div>
          <button
            type="button"
            className="btn btn-sm"
            onClick={handleControlledCleanup}
            disabled={cleanupLoading}
          >
            {cleanupLoading ? 'Cleaning...' : 'Run Expired History Cleanup'}
          </button>
        </div>
      </div>
    </>
  );
}

import {
  AlertCircle,
  Calendar,
  CheckCheck,
  CheckCircle2,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import EmptyState from '../components/EmptyState.jsx';
import TaskCard from '../components/TaskCard.jsx';
import { useTasks } from '../hooks/useTasks.js';
import {
  addDaysToDateString,
  formatDisplayDate,
  getTodayIST,
  isPastDate,
} from '../utils/dateHelpers.js';
import { TASK_STATUS } from '../utils/progressHelpers.js';

export default function DailyReview() {
  const todayStr = getTodayIST();
  const minDate = addDaysToDateString(todayStr, -29);
  const [selectedDate, setSelectedDate] = useState(todayStr);
  const [feedback, setFeedback] = useState('');

  const {
    schedule,
    tasks,
    stats,
    loading,
    saving,
    error,
    reload,
    editTask,
    changeTaskStatus,
    markRemainingMissed,
    completeReview,
  } = useTasks(selectedDate, { autoRollover: true });

  const pendingTasks = tasks.filter((t) => t.status === TASK_STATUS.PENDING);
  const isDatePast = isPastDate(selectedDate, todayStr);
  const isReviewDone = Boolean(schedule?.review_completed) && stats.pending === 0;

  async function handleStatusChange(taskId, nextStatus) {
    setFeedback('');
    await changeTaskStatus(taskId, nextStatus);
    setFeedback(`Task marked as ${nextStatus.toLowerCase()}.`);
  }

  async function handleMarkAllRemainingMissed() {
    if (!pendingTasks.length) return;
    setFeedback('');
    await markRemainingMissed(pendingTasks.map((t) => t.id));
    await completeReview(true);
    setFeedback(
      `Marked ${pendingTasks.length} pending ${pendingTasks.length === 1 ? 'task' : 'tasks'} as missed and finalized review.`
    );
  }

  async function handleFinalizeReview() {
    if (!schedule) return;
    setFeedback('');
    await completeReview(true);
    setFeedback('Daily review marked complete.');
  }

  return (
    <>
      <div className="card">
        <div className="toolbar-row">
          <div>
            <h2 className="section-title">Daily Review — {formatDisplayDate(selectedDate)}</h2>
            <p className="section-subtitle">
              Evaluate pending tasks as completed or missed to lock in an accurate daily summary.
            </p>
          </div>

          <div className="date-switcher">
            <button
              type="button"
              className={`btn btn-sm ${selectedDate === todayStr ? 'btn-primary' : ''}`}
              onClick={() => {
                setFeedback('');
                setSelectedDate(todayStr);
              }}
            >
              Today
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Calendar size={15} color="var(--text-muted)" />
              <input
                type="date"
                className="input"
                aria-label="Select date to review"
                min={minDate}
                max={todayStr}
                value={selectedDate}
                onChange={(e) => {
                  if (e.target.value) {
                    setFeedback('');
                    setSelectedDate(e.target.value);
                  }
                }}
                style={{ width: 'auto', padding: '6px 10px', fontSize: '0.84rem' }}
              />
            </div>
          </div>
        </div>
      </div>

      {isDatePast && (
        <div className="banner banner-info" role="status">
          <span>
            This date has already ended in Asia/Kolkata (IST). Any previously pending tasks were
            automatically marked as missed, and you can still adjust final outcomes below.
          </span>
        </div>
      )}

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
          <button type="button" className="btn btn-sm" onClick={reload}>
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      )}

      {/* Daily Summary Card */}
      <section className="card" aria-label="Daily Review Summary">
        <div className="section-header">
          <div>
            <h2 className="section-title">Daily Performance Summary</h2>
            <p className="section-subtitle">
              {stats.total === 0
                ? 'No tasks scheduled for this date.'
                : stats.pending > 0
                  ? `${stats.pending} pending ${stats.pending === 1 ? 'task' : 'tasks'} still need review.`
                  : 'All tasks for this day have a final outcome.'}
            </p>
          </div>

          {stats.total > 0 && (
            <span className={`status-badge ${isReviewDone ? 'completed' : 'pending'}`}>
              {isReviewDone ? (
                <>
                  <CheckCircle2 size={13} /> Review Completed
                </>
              ) : (
                <>Review In Progress</>
              )}
            </span>
          )}
        </div>

        <div className="summary-bar">
          <div className="summary-metric">
            <div className="summary-metric-label">Total Tasks</div>
            <div className="summary-metric-value">{stats.total}</div>
          </div>
          <div className="summary-metric">
            <div className="summary-metric-label">Completed</div>
            <div className="summary-metric-value" style={{ color: 'var(--status-green)' }}>
              {stats.completed}
            </div>
          </div>
          <div className="summary-metric">
            <div className="summary-metric-label">Missed</div>
            <div className="summary-metric-value" style={{ color: 'var(--status-red)' }}>
              {stats.missed}
            </div>
          </div>
          <div className="summary-metric">
            <div className="summary-metric-label">Pending</div>
            <div className="summary-metric-value" style={{ color: 'var(--status-grey)' }}>
              {stats.pending}
            </div>
          </div>
          <div className="summary-metric">
            <div className="summary-metric-label">Completion %</div>
            <div className="summary-metric-value" style={{ color: '#60a5fa' }}>
              {stats.completionPercentage}%
            </div>
          </div>
        </div>

        {stats.total > 0 && (
          <div
            style={{
              marginTop: 16,
              display: 'flex',
              justifyContent: 'flex-end',
              gap: 10,
              flexWrap: 'wrap',
            }}
          >
            {pendingTasks.length > 0 && (
              <button
                type="button"
                className="btn btn-danger btn-sm"
                onClick={handleMarkAllRemainingMissed}
                disabled={saving}
              >
                <XCircle size={14} /> Mark Remaining Pending as Missed ({pendingTasks.length})
              </button>
            )}
            {pendingTasks.length === 0 && !schedule?.review_completed && (
              <button
                type="button"
                className="btn btn-primary btn-sm"
                onClick={handleFinalizeReview}
                disabled={saving}
              >
                <CheckCheck size={14} /> Finalize Daily Review
              </button>
            )}
          </div>
        )}
      </section>

      {loading ? (
        <div className="card loading-state">
          <Loader2 size={24} className="spin" />
          <span>Loading tasks for review...</span>
        </div>
      ) : tasks.length === 0 ? (
        <EmptyState
          title={`No tasks to review for ${formatDisplayDate(selectedDate)}`}
          description="There are no scheduled tasks recorded on this date."
          action={
            <Link to="/planner" className="btn btn-primary btn-sm">
              Go to Daily Planner
            </Link>
          }
        />
      ) : (
        <>
          {pendingTasks.length > 0 && (
            <section aria-label="Pending tasks requiring review">
              <div className="section-header">
                <div>
                  <h2 className="section-title">Pending Review ({pendingTasks.length})</h2>
                  <p className="section-subtitle">
                    Mark each pending task as Completed or Missed.
                  </p>
                </div>
              </div>
              <div className="task-list">
                {pendingTasks.map((task) => (
                  <TaskCard
                    key={task.id}
                    task={task}
                    disabled={saving}
                    reviewMode
                    onEdit={editTask}
                    onStatusChange={handleStatusChange}
                  />
                ))}
              </div>
            </section>
          )}

          <section aria-label="All tasks for selected day">
            <div className="section-header">
              <div>
                <h2 className="section-title">All Tasks for {formatDisplayDate(selectedDate)}</h2>
                <p className="section-subtitle">
                  Complete list of tasks and their current outcomes.
                </p>
              </div>
            </div>
            <div className="task-list">
              {tasks.map((task) => (
                <TaskCard
                  key={task.id}
                  task={task}
                  disabled={saving}
                  reviewMode
                  onEdit={editTask}
                  onStatusChange={handleStatusChange}
                />
              ))}
            </div>
          </section>
        </>
      )}
    </>
  );
}

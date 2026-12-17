import {
  AlertCircle,
  CalendarPlus,
  CheckCircle2,
  Clock,
  ListTodo,
  Loader2,
  RefreshCw,
  XCircle,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import ContributionHeatmap from '../components/ContributionHeatmap.jsx';
import EmptyState from '../components/EmptyState.jsx';
import ProgressCard from '../components/ProgressCard.jsx';
import TaskCard from '../components/TaskCard.jsx';
import { useTasks } from '../hooks/useTasks.js';
import { getHistoryWindow } from '../services/historyService.js';
import { formatDisplayDate, getTodayIST } from '../utils/dateHelpers.js';

export default function Dashboard() {
  const todayStr = getTodayIST();
  const {
    tasks,
    stats,
    loading,
    saving,
    error,
    rolledOverCount,
    reload,
    editTask,
    changeTaskStatus,
  } = useTasks(todayStr, { autoRollover: true });

  const [heatmapData, setHeatmapData] = useState({ schedules: [], tasks: [] });
  const [heatmapLoading, setHeatmapLoading] = useState(true);
  const [heatmapError, setHeatmapError] = useState(null);
  const [feedback, setFeedback] = useState('');

  const loadHeatmap = useCallback(async () => {
    setHeatmapLoading(true);
    setHeatmapError(null);
    try {
      const data = await getHistoryWindow(30, todayStr);
      setHeatmapData({ schedules: data.schedules, tasks: data.tasks });
    } catch (err) {
      setHeatmapError(err.message || 'Unable to load 30-day heatmap.');
    } finally {
      setHeatmapLoading(false);
    }
  }, [todayStr]);

  useEffect(() => {
    loadHeatmap();
  }, [loadHeatmap]);

  async function handleStatusChange(taskId, nextStatus) {
    setFeedback('');
    await changeTaskStatus(taskId, nextStatus);
    await loadHeatmap();
    setFeedback(`Task marked as ${nextStatus.toLowerCase()}.`);
  }

  async function handleEditTask(taskId, payload) {
    setFeedback('');
    await editTask(taskId, payload);
    await loadHeatmap();
    setFeedback('Task details updated.');
  }

  async function handleRetry() {
    await Promise.all([reload(), loadHeatmap()]);
  }

  return (
    <>
      {rolledOverCount > 0 && (
        <div className="banner banner-info" role="status">
          <span>
            Date rollover detected: {rolledOverCount} unfinished{' '}
            {rolledOverCount === 1 ? 'task' : 'tasks'} from previous days marked as missed.
          </span>
        </div>
      )}

      {feedback && (
        <div className="banner banner-success" role="status">
          <span>{feedback}</span>
        </div>
      )}

      {(error || heatmapError) && (
        <div className="banner banner-error" role="alert">
          <div className="banner-content">
            <AlertCircle size={17} style={{ flexShrink: 0, marginTop: 2 }} />
            <span>{error || heatmapError}</span>
          </div>
          <button type="button" className="btn btn-sm" onClick={handleRetry}>
            <RefreshCw size={13} /> Retry
          </button>
        </div>
      )}

      {/* Section B: Four Statistics Cards */}
      <section aria-label="Today's statistics">
        <div className="section-header">
          <div>
            <h2 className="section-title">Today&apos;s Progress</h2>
            <p className="section-subtitle">
              {formatDisplayDate(todayStr)} · {stats.completionPercentage}% completion
            </p>
          </div>
          <Link to="/planner" className="btn btn-primary btn-sm">
            <CalendarPlus size={14} /> Plan Tomorrow
          </Link>
        </div>

        <div className="stats-grid">
          <ProgressCard
            label="Total Tasks"
            value={stats.total}
            subtitle="Scheduled for today"
            icon={ListTodo}
            tone="blue"
          />
          <ProgressCard
            label="Completed Tasks"
            value={stats.completed}
            subtitle={`${stats.completionPercentage}% completed`}
            icon={CheckCircle2}
            tone="green"
          />
          <ProgressCard
            label="Pending Tasks"
            value={stats.pending}
            subtitle="Awaiting completion"
            icon={Clock}
            tone="grey"
          />
          <ProgressCard
            label="Missed Tasks"
            value={stats.missed}
            subtitle="Not completed"
            icon={XCircle}
            tone="red"
          />
        </div>
      </section>

      {/* Section C: Today's Tasks */}
      <section aria-label="Today's scheduled tasks">
        <div className="section-header">
          <div>
            <h2 className="section-title">Today&apos;s Schedule</h2>
            <p className="section-subtitle">
              Mark tasks complete as you progress or update details without losing status.
            </p>
          </div>
          {stats.pending > 0 && (
            <Link to="/review" className="btn btn-sm">
              Review Pending ({stats.pending})
            </Link>
          )}
        </div>

        {loading ? (
          <div className="card loading-state">
            <Loader2 size={24} className="spin" />
            <span>Loading today&apos;s schedule from Supabase...</span>
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState
            title="No tasks scheduled for today"
            description="Plan your schedule in advance using the Daily Planner so every day starts with clear priorities."
            action={
              <Link to="/planner" className="btn btn-primary btn-sm">
                <CalendarPlus size={14} /> Open Daily Planner
              </Link>
            }
          />
        ) : (
          <div className="task-list">
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                disabled={saving}
                onEdit={handleEditTask}
                onStatusChange={handleStatusChange}
              />
            ))}
          </div>
        )}
      </section>

      {/* Section D: GitHub-Style 30-Day Contribution Heatmap */}
      {heatmapLoading ? (
        <div className="card loading-state">
          <Loader2 size={22} className="spin" />
          <span>Calculating 30-day contribution heatmap...</span>
        </div>
      ) : (
        <ContributionHeatmap schedules={heatmapData.schedules} tasks={heatmapData.tasks} days={30} />
      )}
    </>
  );
}

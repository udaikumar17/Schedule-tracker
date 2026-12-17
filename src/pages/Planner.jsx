import { AlertCircle, Calendar, Info, Loader2, RefreshCw } from 'lucide-react';
import { useState } from 'react';
import EmptyState from '../components/EmptyState.jsx';
import TaskCard from '../components/TaskCard.jsx';
import TaskForm from '../components/TaskForm.jsx';
import { useTasks } from '../hooks/useTasks.js';
import {
  formatDisplayDate,
  getTodayIST,
  getTomorrowIST,
  isPastDate,
} from '../utils/dateHelpers.js';

export default function Planner() {
  const todayStr = getTodayIST();
  const tomorrowStr = getTomorrowIST();
  const [selectedDate, setSelectedDate] = useState(tomorrowStr);
  const [successMsg, setSuccessMsg] = useState('');

  const { tasks, stats, loading, saving, error, reload, addTask, editTask, changeTaskStatus } =
    useTasks(selectedDate);

  const isSelectedPast = isPastDate(selectedDate, todayStr);

  async function handleAddTask(payload) {
    setSuccessMsg('');
    await addTask(payload);
    setSuccessMsg(`Task added to ${formatDisplayDate(selectedDate)}.`);
  }

  async function handleEditTask(taskId, payload) {
    setSuccessMsg('');
    await editTask(taskId, payload);
    setSuccessMsg('Task updated. Status preserved.');
  }

  function handleDatePick(nextDate) {
    if (!nextDate) return;
    setSuccessMsg('');
    setSelectedDate(nextDate);
  }

  return (
    <>
      <div className="card">
        <div className="toolbar-row">
          <div>
            <h2 className="section-title">Schedule Date</h2>
            <p className="section-subtitle">
              Plan tomorrow&apos;s tasks ahead of time. Day boundaries follow Asia/Kolkata (IST).
            </p>
          </div>

          <div className="date-switcher">
            <button
              type="button"
              className={`btn btn-sm ${selectedDate === todayStr ? 'btn-primary' : ''}`}
              onClick={() => handleDatePick(todayStr)}
            >
              Today ({todayStr})
            </button>
            <button
              type="button"
              className={`btn btn-sm ${selectedDate === tomorrowStr ? 'btn-primary' : ''}`}
              onClick={() => handleDatePick(tomorrowStr)}
            >
              Tomorrow ({tomorrowStr})
            </button>
            <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
              <Calendar size={15} color="var(--text-muted)" />
              <input
                type="date"
                className="input"
                aria-label="Select schedule date"
                min={todayStr}
                value={selectedDate}
                onChange={(e) => handleDatePick(e.target.value)}
                style={{ width: 'auto', padding: '6px 10px', fontSize: '0.84rem' }}
              />
            </div>
          </div>
        </div>
      </div>

      {successMsg && (
        <div className="banner banner-success" role="status">
          <span>{successMsg}</span>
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

      <div className="card">
        <div className="section-header">
          <div>
            <h2 className="section-title">Add Task for {formatDisplayDate(selectedDate)}</h2>
            <p className="section-subtitle">
              Tasks start as Pending and cannot be deleted once created.
            </p>
          </div>
        </div>

        {isSelectedPast ? (
          <div className="banner banner-info">
            <div className="banner-content">
              <Info size={17} style={{ flexShrink: 0, marginTop: 2 }} />
              <span>
                Past dates cannot receive new planned tasks. Select Today, Tomorrow, or a future
                date.
              </span>
            </div>
          </div>
        ) : (
          <TaskForm
            onSubmit={handleAddTask}
            disabled={saving}
            dateLabel={formatDisplayDate(selectedDate)}
          />
        )}
      </div>

      <section aria-label="Planned tasks for selected date">
        <div className="section-header">
          <div>
            <h2 className="section-title">
              Planned Tasks ({stats.total}) — {formatDisplayDate(selectedDate)}
            </h2>
            <p className="section-subtitle">
              Yesterday&apos;s tasks are never copied automatically. Tasks appear in creation order.
            </p>
          </div>
        </div>

        {loading ? (
          <div className="card loading-state">
            <Loader2 size={24} className="spin" />
            <span>Loading schedule for {selectedDate}...</span>
          </div>
        ) : tasks.length === 0 ? (
          <EmptyState
            title={`No tasks planned for ${formatDisplayDate(selectedDate)}`}
            description="Use the form above to add tasks for this date."
          />
        ) : (
          <div className="task-list">
            {tasks.map((task) => (
              <TaskCard
                key={task.id}
                task={task}
                disabled={saving}
                allowToggleComplete={selectedDate === todayStr}
                onEdit={handleEditTask}
                onStatusChange={selectedDate === todayStr ? changeTaskStatus : undefined}
              />
            ))}
          </div>
        )}
      </section>
    </>
  );
}

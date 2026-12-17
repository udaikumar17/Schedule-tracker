import { Check, CheckCircle2, Circle, Pencil, X, XCircle } from 'lucide-react';
import { useState } from 'react';
import { TASK_STATUS } from '../utils/progressHelpers.js';

function StatusIcon({ status }) {
  if (status === TASK_STATUS.COMPLETED) {
    return <CheckCircle2 size={20} color="var(--status-green)" />;
  }
  if (status === TASK_STATUS.MISSED) {
    return <XCircle size={20} color="var(--status-red)" />;
  }
  return <Circle size={20} color="var(--status-grey)" />;
}

function StatusBadge({ status }) {
  if (status === TASK_STATUS.COMPLETED) {
    return (
      <span className="status-badge completed">
        <CheckCircle2 size={12} /> Completed
      </span>
    );
  }
  if (status === TASK_STATUS.MISSED) {
    return (
      <span className="status-badge missed">
        <XCircle size={12} /> Missed
      </span>
    );
  }
  return (
    <span className="status-badge pending">
      <Circle size={12} /> Pending
    </span>
  );
}

export default function TaskCard({
  task,
  onEdit,
  onStatusChange,
  disabled = false,
  allowEdit = true,
  allowToggleComplete = true,
  reviewMode = false,
}) {
  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState(task.title);
  const [draftDescription, setDraftDescription] = useState(task.description || '');
  const [editError, setEditError] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const isCompleted = task.status === TASK_STATUS.COMPLETED;
  const isMissed = task.status === TASK_STATUS.MISSED;

  function startEdit() {
    setDraftTitle(task.title);
    setDraftDescription(task.description || '');
    setEditError('');
    setIsEditing(true);
  }

  function cancelEdit() {
    setIsEditing(false);
    setEditError('');
  }

  async function handleSaveEdit(e) {
    e.preventDefault();
    const trimmed = draftTitle.trim();
    if (!trimmed) {
      setEditError('Task name is required.');
      return;
    }

    setIsSubmitting(true);
    setEditError('');
    try {
      await onEdit(task.id, {
        title: trimmed,
        description: draftDescription.trim(),
      });
      setIsEditing(false);
    } catch (err) {
      setEditError(err.message || 'Unable to save changes.');
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleQuickToggle() {
    if (!allowToggleComplete || disabled || !onStatusChange) return;
    const nextStatus = isCompleted ? TASK_STATUS.PENDING : TASK_STATUS.COMPLETED;
    await onStatusChange(task.id, nextStatus);
  }

  return (
    <article className="task-card" aria-label={`Task: ${task.title}`}>
      {isEditing ? (
        <form className="task-edit-box" onSubmit={handleSaveEdit}>
          <div className="field-group">
            <label className="field-label" htmlFor={`edit-title-${task.id}`}>
              Task name
            </label>
            <input
              id={`edit-title-${task.id}`}
              className="input"
              type="text"
              value={draftTitle}
              onChange={(e) => setDraftTitle(e.target.value)}
              placeholder="Enter task name"
              disabled={isSubmitting}
              autoFocus
            />
          </div>

          <div className="field-group">
            <label className="field-label" htmlFor={`edit-desc-${task.id}`}>
              Description (optional)
            </label>
            <textarea
              id={`edit-desc-${task.id}`}
              className="textarea"
              value={draftDescription}
              onChange={(e) => setDraftDescription(e.target.value)}
              placeholder="Add notes or context"
              disabled={isSubmitting}
            />
          </div>

          {editError && (
            <div className="banner banner-error" role="alert">
              <span>{editError}</span>
            </div>
          )}

          <div className="task-edit-actions">
            <button
              type="button"
              className="btn btn-ghost btn-sm"
              onClick={cancelEdit}
              disabled={isSubmitting}
            >
              <X size={14} /> Cancel
            </button>
            <button type="submit" className="btn btn-primary btn-sm" disabled={isSubmitting}>
              <Check size={14} /> {isSubmitting ? 'Saving...' : 'Save changes'}
            </button>
          </div>
        </form>
      ) : (
        <div className="task-card-row">
          <div className="task-card-main">
            <button
              type="button"
              className="task-status-btn"
              onClick={handleQuickToggle}
              disabled={!allowToggleComplete || disabled}
              title={
                allowToggleComplete
                  ? isCompleted
                    ? 'Mark as pending'
                    : 'Mark as completed'
                  : `Status: ${task.status}`
              }
              aria-label={
                allowToggleComplete
                  ? isCompleted
                    ? `Mark "${task.title}" as pending`
                    : `Mark "${task.title}" as completed`
                  : `${task.title} status ${task.status}`
              }
            >
              <StatusIcon status={task.status} />
            </button>

            <div style={{ minWidth: 0, flex: 1 }}>
              <h3 className={`task-title ${isCompleted ? 'is-completed' : ''}`}>{task.title}</h3>
              {task.description && <p className="task-description">{task.description}</p>}
            </div>
          </div>

          <div className="task-actions">
            <StatusBadge status={task.status} />

            {reviewMode && onStatusChange && (
              <>
                <button
                  type="button"
                  className={`btn btn-sm ${isCompleted ? 'btn-success' : ''}`}
                  onClick={() => onStatusChange(task.id, TASK_STATUS.COMPLETED)}
                  disabled={disabled || isCompleted}
                >
                  <CheckCircle2 size={14} /> Completed
                </button>
                <button
                  type="button"
                  className={`btn btn-sm ${isMissed ? 'btn-danger' : ''}`}
                  onClick={() => onStatusChange(task.id, TASK_STATUS.MISSED)}
                  disabled={disabled || isMissed}
                >
                  <XCircle size={14} /> Missed
                </button>
              </>
            )}

            {!reviewMode && allowToggleComplete && onStatusChange && (
              <button
                type="button"
                className={`btn btn-sm ${isCompleted ? '' : 'btn-success'}`}
                onClick={handleQuickToggle}
                disabled={disabled}
              >
                {isCompleted ? 'Reopen' : 'Complete'}
              </button>
            )}

            {allowEdit && onEdit && (
              <button
                type="button"
                className="btn btn-sm"
                onClick={startEdit}
                disabled={disabled}
                aria-label={`Edit "${task.title}"`}
              >
                <Pencil size={13} /> Edit
              </button>
            )}
          </div>
        </div>
      )}
    </article>
  );
}

import { Plus } from 'lucide-react';
import { useState } from 'react';

export default function TaskForm({ onSubmit, disabled = false, dateLabel }) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [validationError, setValidationError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    const trimmed = title.trim();
    if (!trimmed) {
      setValidationError('Please enter a task name before saving.');
      return;
    }

    setValidationError('');
    setSubmitting(true);
    try {
      await onSubmit({
        title: trimmed,
        description: description.trim(),
      });
      setTitle('');
      setDescription('');
    } catch (err) {
      setValidationError(err.message || 'Failed to add task.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form className="task-form" onSubmit={handleSubmit} noValidate>
      <div className="field-group">
        <label className="field-label" htmlFor="new-task-title">
          Task name <span style={{ color: 'var(--status-red)' }}>*</span>
        </label>
        <input
          id="new-task-title"
          className="input"
          type="text"
          value={title}
          onChange={(e) => {
            setTitle(e.target.value);
            if (validationError) setValidationError('');
          }}
          placeholder="e.g., Complete system design notes"
          disabled={disabled || submitting}
          maxLength={200}
        />
      </div>

      <div className="field-group">
        <label className="field-label" htmlFor="new-task-desc">
          Description (optional)
        </label>
        <textarea
          id="new-task-desc"
          className="textarea"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          placeholder="Optional details or definition of done"
          disabled={disabled || submitting}
          maxLength={1000}
        />
      </div>

      {validationError && (
        <div className="banner banner-error" role="alert">
          <span>{validationError}</span>
        </div>
      )}

      <div className="task-form-footer">
        <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
          {dateLabel ? `Adding to schedule for ${dateLabel}` : 'Tasks are saved permanently to Supabase.'}
        </span>
        <button type="submit" className="btn btn-primary" disabled={disabled || submitting}>
          <Plus size={16} /> {submitting ? 'Saving task...' : 'Add task'}
        </button>
      </div>
    </form>
  );
}

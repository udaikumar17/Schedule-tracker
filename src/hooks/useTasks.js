import { useCallback, useEffect, useState } from 'react';
import {
  getOrCreateSchedule,
  markReviewCompleted,
  rolloverPastPendingTasks,
} from '../services/scheduleService.js';
import {
  createTask,
  getScheduleWithTasksByDate,
  markTasksMissedBatch,
  updateTaskDetails,
  updateTaskStatus,
} from '../services/taskService.js';
import { getTodayIST } from '../utils/dateHelpers.js';
import { calculateTaskStats } from '../utils/progressHelpers.js';

export function useTasks(selectedDate = getTodayIST(), { autoRollover = false } = {}) {
  const [schedule, setSchedule] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [rolledOverCount, setRolledOverCount] = useState(0);

  const loadTasks = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (autoRollover) {
        const count = await rolloverPastPendingTasks(getTodayIST());
        setRolledOverCount(count);
      }
      const result = await getScheduleWithTasksByDate(selectedDate);
      setSchedule(result.schedule);
      setTasks(result.tasks);
    } catch (err) {
      setError(err.message || 'Unable to load tasks.');
    } finally {
      setLoading(false);
    }
  }, [selectedDate, autoRollover]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  const addTask = useCallback(
    async ({ title, description }) => {
      setSaving(true);
      setError(null);
      try {
        const activeSchedule = schedule || (await getOrCreateSchedule(selectedDate));
        if (!schedule) {
          setSchedule(activeSchedule);
        }
        const created = await createTask({
          scheduleId: activeSchedule.id,
          scheduleDate: selectedDate,
          title,
          description,
        });
        setTasks((prev) => [...prev, created]);
        return created;
      } catch (err) {
        setError(err.message || 'Failed to add task.');
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [schedule, selectedDate]
  );

  const editTask = useCallback(async (taskId, { title, description }) => {
    setSaving(true);
    setError(null);
    try {
      const updated = await updateTaskDetails(taskId, { title, description });
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
      return updated;
    } catch (err) {
      setError(err.message || 'Failed to update task.');
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  const changeTaskStatus = useCallback(async (taskId, status) => {
    setSaving(true);
    setError(null);
    try {
      const updated = await updateTaskStatus(taskId, status);
      setTasks((prev) => prev.map((t) => (t.id === taskId ? updated : t)));
      return updated;
    } catch (err) {
      setError(err.message || 'Failed to update task status.');
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  const markRemainingMissed = useCallback(async (pendingTaskIds) => {
    setSaving(true);
    setError(null);
    try {
      const updatedRows = await markTasksMissedBatch(pendingTaskIds);
      const updatedMap = new Map(updatedRows.map((row) => [row.id, row]));
      setTasks((prev) => prev.map((t) => updatedMap.get(t.id) || t));
      return updatedRows;
    } catch (err) {
      setError(err.message || 'Failed to mark pending tasks as missed.');
      throw err;
    } finally {
      setSaving(false);
    }
  }, []);

  const completeReview = useCallback(
    async (completed = true) => {
      if (!schedule) return null;
      setSaving(true);
      setError(null);
      try {
        const updated = await markReviewCompleted(schedule.id, completed);
        setSchedule(updated);
        return updated;
      } catch (err) {
        setError(err.message || 'Failed to update review state.');
        throw err;
      } finally {
        setSaving(false);
      }
    },
    [schedule]
  );

  const stats = calculateTaskStats(tasks);

  return {
    schedule,
    tasks,
    stats,
    loading,
    saving,
    error,
    rolledOverCount,
    reload: loadTasks,
    addTask,
    editTask,
    changeTaskStatus,
    markRemainingMissed,
    completeReview,
  };
}

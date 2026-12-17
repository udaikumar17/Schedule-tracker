import { addDaysToDateString, getWeekStartDateString } from './dateHelpers.js';

export const TASK_STATUS = {
  PENDING: 'PENDING',
  COMPLETED: 'COMPLETED',
  MISSED: 'MISSED',
};

export const VALID_TASK_STATUSES = new Set(Object.values(TASK_STATUS));

/**
 * Computes summary counts and completion percentage for an array of tasks.
 */
export function calculateTaskStats(tasks = []) {
  const total = tasks.length;
  let completed = 0;
  let pending = 0;
  let missed = 0;

  for (const task of tasks) {
    if (task.status === TASK_STATUS.COMPLETED) completed += 1;
    else if (task.status === TASK_STATUS.MISSED) missed += 1;
    else pending += 1;
  }

  const completionPercentage = total === 0 ? 0 : Math.round((completed / total) * 100);

  return {
    total,
    completed,
    pending,
    missed,
    completionPercentage,
  };
}

/**
 * Groups an array of task records by their schedule_id.
 */
export function groupTasksByScheduleId(tasks = []) {
  const map = {};
  for (const task of tasks) {
    if (!map[task.schedule_id]) {
      map[task.schedule_id] = [];
    }
    map[task.schedule_id].push(task);
  }
  return map;
}

/**
 * Aggregates schedules and tasks into weekly summary buckets (Monday-Sunday).
 */
export function calculateWeeklySummaries(schedules = [], tasksByScheduleId = {}) {
  const weekBuckets = new Map();

  for (const schedule of schedules) {
    const weekStart = getWeekStartDateString(schedule.schedule_date);
    if (!weekBuckets.has(weekStart)) {
      weekBuckets.set(weekStart, {
        weekStart,
        weekEnd: addDaysToDateString(weekStart, 6),
        daysScheduled: 0,
        reviewedDays: 0,
        tasks: [],
      });
    }

    const bucket = weekBuckets.get(weekStart);
    bucket.daysScheduled += 1;
    if (schedule.review_completed) {
      bucket.reviewedDays += 1;
    }

    const dayTasks = tasksByScheduleId[schedule.id] || [];
    bucket.tasks.push(...dayTasks);
  }

  return Array.from(weekBuckets.values())
    .sort((a, b) => b.weekStart.localeCompare(a.weekStart))
    .map((bucket) => {
      const stats = calculateTaskStats(bucket.tasks);
      return {
        weekStart: bucket.weekStart,
        weekEnd: bucket.weekEnd,
        daysScheduled: bucket.daysScheduled,
        reviewedDays: bucket.reviewedDays,
        ...stats,
      };
    });
}

import { formatDisplayDate, getPastDateStrings, getTodayIST } from './dateHelpers.js';
import { calculateTaskStats, groupTasksByScheduleId } from './progressHelpers.js';

export const HEATMAP_DAYS = 30;

/**
 * Maps daily schedule state and completion percentage to heatmap intensity level.
 * - 'none': No schedule or 0 scheduled tasks
 * - 'level-0': Scheduled tasks exist, 0% completed (darkest green)
 * - 'level-1': 1-25%
 * - 'level-2': 26-50%
 * - 'level-3': 51-75%
 * - 'level-4': 76-99%
 * - 'level-5': 100% (brightest green)
 */
export function getHeatmapLevel(hasSchedule, totalTasks, completionPercentage) {
  if (!hasSchedule || totalTasks === 0) {
    return 'none';
  }
  if (completionPercentage <= 0) return 'level-0';
  if (completionPercentage <= 25) return 'level-1';
  if (completionPercentage <= 50) return 'level-2';
  if (completionPercentage <= 75) return 'level-3';
  if (completionPercentage < 100) return 'level-4';
  return 'level-5';
}

/**
 * Builds an ordered 30-day array of heatmap cell view models from real Supabase schedules & tasks.
 */
export function buildHeatmapCells(
  schedules = [],
  tasks = [],
  days = HEATMAP_DAYS,
  endDateStr = getTodayIST()
) {
  const dateStrings = getPastDateStrings(days, endDateStr);
  const scheduleByDate = new Map();
  for (const schedule of schedules) {
    scheduleByDate.set(schedule.schedule_date, schedule);
  }

  const tasksBySchedule = groupTasksByScheduleId(tasks);

  return dateStrings.map((date) => {
    const schedule = scheduleByDate.get(date) || null;
    const dayTasks = schedule ? tasksBySchedule[schedule.id] || [] : [];
    const stats = calculateTaskStats(dayTasks);
    const hasSchedule = Boolean(schedule);
    const level = getHeatmapLevel(hasSchedule, stats.total, stats.completionPercentage);

    return {
      date,
      formattedDate: formatDisplayDate(date),
      hasSchedule,
      scheduleId: schedule?.id || null,
      reviewCompleted: Boolean(schedule?.review_completed),
      ...stats,
      level,
    };
  });
}

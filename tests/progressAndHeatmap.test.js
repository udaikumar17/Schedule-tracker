import { describe, expect, it } from 'vitest';
import { buildHeatmapCells, getHeatmapLevel } from '../src/utils/heatmapHelpers.js';
import {
  TASK_STATUS,
  calculateTaskStats,
  calculateWeeklySummaries,
  groupTasksByScheduleId,
} from '../src/utils/progressHelpers.js';

describe('progressHelpers & heatmapHelpers', () => {
  it('calculates task statistics and completion percentage accurately', () => {
    const stats = calculateTaskStats([
      { status: TASK_STATUS.COMPLETED },
      { status: TASK_STATUS.COMPLETED },
      { status: TASK_STATUS.COMPLETED },
      { status: TASK_STATUS.MISSED },
      { status: TASK_STATUS.PENDING },
    ]);

    expect(stats).toEqual({
      total: 5,
      completed: 3,
      pending: 1,
      missed: 1,
      completionPercentage: 60,
    });

    expect(calculateTaskStats([])).toEqual({
      total: 0,
      completed: 0,
      pending: 0,
      missed: 0,
      completionPercentage: 0,
    });
  });

  it('maps completion percentages to exact GitHub-style intensity levels', () => {
    expect(getHeatmapLevel(false, 0, 0)).toBe('none');
    expect(getHeatmapLevel(true, 0, 0)).toBe('none');
    expect(getHeatmapLevel(true, 4, 0)).toBe('level-0');
    expect(getHeatmapLevel(true, 4, 25)).toBe('level-1');
    expect(getHeatmapLevel(true, 4, 50)).toBe('level-2');
    expect(getHeatmapLevel(true, 4, 75)).toBe('level-3');
    expect(getHeatmapLevel(true, 5, 80)).toBe('level-4');
    expect(getHeatmapLevel(true, 3, 100)).toBe('level-5');
  });

  it('builds 30-day heatmap cells from real schedules and tasks', () => {
    const schedules = [
      { id: 's1', schedule_date: '2026-12-16', review_completed: true },
      { id: 's2', schedule_date: '2026-12-17', review_completed: false },
    ];
    const tasks = [
      { id: 't1', schedule_id: 's1', status: TASK_STATUS.COMPLETED },
      { id: 't2', schedule_id: 's1', status: TASK_STATUS.COMPLETED },
      { id: 't3', schedule_id: 's2', status: TASK_STATUS.COMPLETED },
      { id: 't4', schedule_id: 's2', status: TASK_STATUS.PENDING },
    ];

    const cells = buildHeatmapCells(schedules, tasks, 30, '2026-12-17');
    expect(cells).toHaveLength(30);

    const dec15 = cells.find((c) => c.date === '2026-12-15');
    expect(dec15.hasSchedule).toBe(false);
    expect(dec15.level).toBe('none');

    const dec16 = cells.find((c) => c.date === '2026-12-16');
    expect(dec16.completionPercentage).toBe(100);
    expect(dec16.level).toBe('level-5');

    const dec17 = cells.find((c) => c.date === '2026-12-17');
    expect(dec17.completionPercentage).toBe(50);
    expect(dec17.level).toBe('level-2');
    expect(dec17.pending).toBe(1);
  });

  it('computes weekly summaries sorted newest week first', () => {
    const schedules = [
      { id: 's1', schedule_date: '2026-12-10', review_completed: true },
      { id: 's2', schedule_date: '2026-12-16', review_completed: true },
      { id: 's3', schedule_date: '2026-12-17', review_completed: false },
    ];
    const tasks = [
      { id: 't1', schedule_id: 's1', status: TASK_STATUS.MISSED },
      { id: 't2', schedule_id: 's2', status: TASK_STATUS.COMPLETED },
      { id: 't3', schedule_id: 's3', status: TASK_STATUS.COMPLETED },
      { id: 't4', schedule_id: 's3', status: TASK_STATUS.PENDING },
    ];

    const grouped = groupTasksByScheduleId(tasks);
    const weeks = calculateWeeklySummaries(schedules, grouped);

    expect(weeks).toHaveLength(2);
    expect(weeks[0].weekStart).toBe('2026-12-14');
    expect(weeks[0].daysScheduled).toBe(2);
    expect(weeks[0].total).toBe(3);
    expect(weeks[0].completed).toBe(2);
    expect(weeks[0].completionPercentage).toBe(67);
    expect(weeks[1].weekStart).toBe('2026-12-07');
    expect(weeks[1].missed).toBe(1);
  });
});

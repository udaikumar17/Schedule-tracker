import { formatSupabaseError, requireSupabase } from '../lib/supabaseClient.js';
import { TASK_STATUS, VALID_TASK_STATUSES } from '../utils/progressHelpers.js';
import { getOrCreateSchedule, getScheduleByDate } from './scheduleService.js';

const TASK_SELECT = 'id, user_id, schedule_id, title, description, status, position, created_at, updated_at';

export async function getTasksByScheduleId(scheduleId) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('tasks')
    .select(TASK_SELECT)
    .eq('schedule_id', scheduleId)
    .order('position', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to fetch tasks.'));
  }
  return data || [];
}

export async function getScheduleWithTasksByDate(scheduleDate) {
  const schedule = await getScheduleByDate(scheduleDate);
  if (!schedule) {
    return { schedule: null, tasks: [] };
  }
  const tasks = await getTasksByScheduleId(schedule.id);
  return { schedule, tasks };
}

export async function getTasksForScheduleIds(scheduleIds = []) {
  if (!scheduleIds.length) return [];
  const client = requireSupabase();
  const { data, error } = await client
    .from('tasks')
    .select(TASK_SELECT)
    .in('schedule_id', scheduleIds)
    .order('position', { ascending: true })
    .order('created_at', { ascending: true });

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to fetch tasks for schedules.'));
  }
  return data || [];
}

export async function createTask({ scheduleId, scheduleDate, title, description = '' }) {
  const trimmedTitle = typeof title === 'string' ? title.trim() : '';
  if (!trimmedTitle) {
    throw new Error('Task name is required.');
  }

  let targetScheduleId = scheduleId;
  if (!targetScheduleId) {
    if (!scheduleDate) {
      throw new Error('A valid schedule date is required to create a task.');
    }
    const schedule = await getOrCreateSchedule(scheduleDate);
    targetScheduleId = schedule.id;
  }

  const existingTasks = await getTasksByScheduleId(targetScheduleId);
  const maxPosition = existingTasks.reduce(
    (max, item) => (typeof item.position === 'number' && item.position > max ? item.position : max),
    -1
  );

  const client = requireSupabase();
  const { data, error } = await client
    .from('tasks')
    .insert({
      schedule_id: targetScheduleId,
      title: trimmedTitle,
      description: typeof description === 'string' ? description.trim() : '',
      status: TASK_STATUS.PENDING,
      position: maxPosition + 1,
    })
    .select(TASK_SELECT)
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to create task.'));
  }
  return data;
}

/**
 * Updates ONLY title and description; status is intentionally preserved.
 */
export async function updateTaskDetails(taskId, { title, description = '' }) {
  const trimmedTitle = typeof title === 'string' ? title.trim() : '';
  if (!trimmedTitle) {
    throw new Error('Task name cannot be empty.');
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('tasks')
    .update({
      title: trimmedTitle,
      description: typeof description === 'string' ? description.trim() : '',
    })
    .eq('id', taskId)
    .select(TASK_SELECT)
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to update task details.'));
  }
  return data;
}

export async function updateTaskStatus(taskId, status) {
  if (!VALID_TASK_STATUSES.has(status)) {
    throw new Error(`Invalid task status: ${status}`);
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('tasks')
    .update({ status })
    .eq('id', taskId)
    .select(TASK_SELECT)
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to update task status.'));
  }
  return data;
}

export async function markTasksMissedBatch(taskIds = []) {
  if (!taskIds.length) return [];
  const client = requireSupabase();
  const { data, error } = await client
    .from('tasks')
    .update({ status: TASK_STATUS.MISSED })
    .in('id', taskIds)
    .select(TASK_SELECT);

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to mark pending tasks as missed.'));
  }
  return data || [];
}

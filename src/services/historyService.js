import { formatSupabaseError, requireSupabase } from '../lib/supabaseClient.js';
import { addDaysToDateString, getTodayIST } from '../utils/dateHelpers.js';
import { groupTasksByScheduleId } from '../utils/progressHelpers.js';
import { getSchedulesInRange } from './scheduleService.js';
import { getTasksForScheduleIds } from './taskService.js';

export async function getHistoryWindow(days = 30, endDate = getTodayIST()) {
  const startDate = addDaysToDateString(endDate, -(days - 1));
  const schedules = await getSchedulesInRange(startDate, endDate);
  const scheduleIds = schedules.map((s) => s.id);
  const tasks = await getTasksForScheduleIds(scheduleIds);
  const tasksByScheduleId = groupTasksByScheduleId(tasks);

  return {
    startDate,
    endDate,
    schedules,
    tasks,
    tasksByScheduleId,
  };
}

export async function getAllExportableData() {
  const client = requireSupabase();

  const [schedulesRes, tasksRes, settingsRes] = await Promise.all([
    client
      .from('schedules')
      .select('id, schedule_date, review_completed, created_at, updated_at')
      .order('schedule_date', { ascending: true }),
    client
      .from('tasks')
      .select('id, schedule_id, title, description, status, position, created_at, updated_at')
      .order('position', { ascending: true })
      .order('created_at', { ascending: true }),
    client
      .from('settings')
      .select('id, setting_key, setting_value, updated_at')
      .order('setting_key', { ascending: true }),
  ]);

  if (schedulesRes.error) {
    throw new Error(formatSupabaseError(schedulesRes.error, 'Failed to export schedules.'));
  }
  if (tasksRes.error) {
    throw new Error(formatSupabaseError(tasksRes.error, 'Failed to export tasks.'));
  }
  if (settingsRes.error) {
    throw new Error(formatSupabaseError(settingsRes.error, 'Failed to export settings.'));
  }

  return {
    schedules: schedulesRes.data || [],
    tasks: tasksRes.data || [],
    settings: settingsRes.data || [],
  };
}

export async function runControlledRetentionCleanup(retentionDays = 30, todayStr = getTodayIST()) {
  const client = requireSupabase();
  const { data, error } = await client.rpc('cleanup_expired_history', {
    p_retention_days: retentionDays,
    p_today: todayStr,
  });

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to run retention cleanup.'));
  }
  return data;
}

/**
 * Safely restores validated backup records into Supabase without deleting or overwriting existing tasks.
 */
export async function restoreBackupData(normalizedBackup) {
  const client = requireSupabase();

  const { data: existingSchedules, error: fetchSchedErr } = await client
    .from('schedules')
    .select('id, schedule_date, review_completed');

  if (fetchSchedErr) {
    throw new Error(formatSupabaseError(fetchSchedErr, 'Failed to read existing schedules.'));
  }

  const scheduleMap = new Map();
  for (const s of existingSchedules || []) {
    scheduleMap.set(s.schedule_date, s);
  }

  let schedulesCreated = 0;
  let schedulesSkipped = 0;

  for (const item of normalizedBackup.schedules) {
    const existing = scheduleMap.get(item.schedule_date);
    if (existing) {
      schedulesSkipped += 1;
      if (item.review_completed && !existing.review_completed) {
        await client
          .from('schedules')
          .update({ review_completed: true })
          .eq('id', existing.id);
      }
      continue;
    }

    const { data: created, error: createErr } = await client
      .from('schedules')
      .insert({
        schedule_date: item.schedule_date,
        review_completed: Boolean(item.review_completed),
      })
      .select('id, schedule_date, review_completed')
      .single();

    if (createErr) {
      throw new Error(
        formatSupabaseError(createErr, `Failed to restore schedule for ${item.schedule_date}.`)
      );
    }
    scheduleMap.set(created.schedule_date, created);
    schedulesCreated += 1;
  }

  const targetScheduleIds = Array.from(scheduleMap.values()).map((s) => s.id);
  const existingTasks = await getTasksForScheduleIds(targetScheduleIds);
  const existingTaskIds = new Set(existingTasks.map((t) => t.id));
  const existingSignatures = new Set(
    existingTasks.map((t) => `${t.schedule_id}::${t.title.trim().toLowerCase()}`)
  );

  const maxPositionBySchedule = new Map();
  for (const t of existingTasks) {
    const prev = maxPositionBySchedule.get(t.schedule_id) ?? -1;
    if ((t.position ?? 0) > prev) {
      maxPositionBySchedule.set(t.schedule_id, t.position ?? 0);
    }
  }

  let tasksInserted = 0;
  let tasksSkipped = 0;

  for (const task of normalizedBackup.tasks) {
    const parentSchedule = scheduleMap.get(task.schedule_date);
    if (!parentSchedule) {
      tasksSkipped += 1;
      continue;
    }

    const signature = `${parentSchedule.id}::${task.title.trim().toLowerCase()}`;
    if ((task.id && existingTaskIds.has(task.id)) || existingSignatures.has(signature)) {
      tasksSkipped += 1;
      continue;
    }

    const nextPos = (maxPositionBySchedule.get(parentSchedule.id) ?? -1) + 1;
    maxPositionBySchedule.set(parentSchedule.id, nextPos);

    const { data: inserted, error: insertTaskErr } = await client
      .from('tasks')
      .insert({
        schedule_id: parentSchedule.id,
        title: task.title,
        description: task.description ?? '',
        status: task.status,
        position: nextPos,
      })
      .select('id, schedule_id, title, position')
      .single();

    if (insertTaskErr) {
      throw new Error(
        formatSupabaseError(insertTaskErr, `Failed to restore task "${task.title}".`)
      );
    }

    existingTaskIds.add(inserted.id);
    existingSignatures.add(signature);
    tasksInserted += 1;
  }

  let settingsUpserted = 0;
  for (const setting of normalizedBackup.settings || []) {
    const { error: settingErr } = await client
      .from('settings')
      .upsert(
        {
          setting_key: setting.setting_key,
          setting_value: setting.setting_value ?? {},
        },
        { onConflict: 'user_id,setting_key' }
      );

    if (settingErr) {
      throw new Error(
        formatSupabaseError(settingErr, `Failed to restore setting "${setting.setting_key}".`)
      );
    }
    settingsUpserted += 1;
  }

  return {
    schedulesCreated,
    schedulesSkipped,
    tasksInserted,
    tasksSkipped,
    settingsUpserted,
  };
}

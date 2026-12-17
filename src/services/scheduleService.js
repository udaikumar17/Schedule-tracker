import { formatSupabaseError, requireSupabase } from '../lib/supabaseClient.js';
import { getTodayIST, isValidDateString } from '../utils/dateHelpers.js';

export async function getScheduleByDate(scheduleDate) {
  if (!isValidDateString(scheduleDate)) {
    throw new Error(`Invalid schedule date: ${scheduleDate}`);
  }
  const client = requireSupabase();
  const { data, error } = await client
    .from('schedules')
    .select('id, user_id, schedule_date, review_completed, created_at, updated_at')
    .eq('schedule_date', scheduleDate)
    .maybeSingle();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to fetch schedule.'));
  }
  return data;
}

export async function getOrCreateSchedule(scheduleDate) {
  if (!isValidDateString(scheduleDate)) {
    throw new Error(`Invalid schedule date: ${scheduleDate}`);
  }

  const existing = await getScheduleByDate(scheduleDate);
  if (existing) {
    return existing;
  }

  const client = requireSupabase();
  const { data, error } = await client
    .from('schedules')
    .insert({ schedule_date: scheduleDate })
    .select('id, user_id, schedule_date, review_completed, created_at, updated_at')
    .single();

  if (error) {
    // Handle race condition if schedule was created concurrently
    if (error.code === '23505') {
      const retry = await getScheduleByDate(scheduleDate);
      if (retry) return retry;
    }
    throw new Error(formatSupabaseError(error, 'Failed to create schedule.'));
  }

  return data;
}

export async function getSchedulesInRange(startDate, endDate) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('schedules')
    .select('id, user_id, schedule_date, review_completed, created_at, updated_at')
    .gte('schedule_date', startDate)
    .lte('schedule_date', endDate)
    .order('schedule_date', { ascending: false });

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to fetch schedules.'));
  }
  return data || [];
}

export async function markReviewCompleted(scheduleId, reviewCompleted = true) {
  const client = requireSupabase();
  const { data, error } = await client
    .from('schedules')
    .update({ review_completed: Boolean(reviewCompleted) })
    .eq('id', scheduleId)
    .select('id, user_id, schedule_date, review_completed, created_at, updated_at')
    .single();

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to update review status.'));
  }
  return data;
}

/**
 * Transitions any PENDING tasks on schedules before `todayStr` (Asia/Kolkata) to MISSED.
 */
export async function rolloverPastPendingTasks(todayStr = getTodayIST()) {
  const client = requireSupabase();
  const { data, error } = await client.rpc('mark_past_pending_tasks_missed', {
    p_today: todayStr,
  });

  if (error) {
    throw new Error(formatSupabaseError(error, 'Failed to roll over past pending tasks.'));
  }
  return Number(data || 0);
}

import { isValidDateString } from './dateHelpers.js';
import { VALID_TASK_STATUSES } from './progressHelpers.js';

export const APP_NAME = 'Daily Schedule Tracker';
export const APP_TAGLINE = 'Plan. Execute. Improve.';
export const APP_VERSION = '1.0.0';
export const RETENTION_DAYS = 30;
export const BACKUP_SCHEMA_VERSION = 1;

/**
 * Builds a structured JSON backup payload ready for download.
 */
export function buildBackupPayload({ schedules = [], tasks = [], settings = [] }) {
  return {
    app: APP_NAME,
    version: APP_VERSION,
    schemaVersion: BACKUP_SCHEMA_VERSION,
    exportedAt: new Date().toISOString(),
    timezone: 'Asia/Kolkata',
    retentionDays: RETENTION_DAYS,
    data: {
      schedules: schedules.map((s) => ({
        id: s.id,
        schedule_date: s.schedule_date,
        review_completed: Boolean(s.review_completed),
        created_at: s.created_at,
        updated_at: s.updated_at,
      })),
      tasks: tasks.map((t) => ({
        id: t.id,
        schedule_id: t.schedule_id,
        title: t.title,
        description: t.description ?? '',
        status: t.status,
        position: typeof t.position === 'number' ? t.position : 0,
        created_at: t.created_at,
        updated_at: t.updated_at,
      })),
      settings: settings.map((item) => ({
        id: item.id,
        setting_key: item.setting_key,
        setting_value: item.setting_value ?? {},
        updated_at: item.updated_at,
      })),
    },
  };
}

/**
 * Validates and normalizes an uploaded backup JSON object before restore.
 */
export function validateBackupPayload(rawPayload) {
  const errors = [];

  if (!rawPayload || typeof rawPayload !== 'object' || Array.isArray(rawPayload)) {
    return { valid: false, errors: ['Backup file must contain a JSON object.'], normalized: null };
  }

  const data = rawPayload.data;
  if (!data || typeof data !== 'object' || Array.isArray(data)) {
    return {
      valid: false,
      errors: ['Backup JSON is missing the required "data" object.'],
      normalized: null,
    };
  }

  if (!Array.isArray(data.schedules)) {
    errors.push('"data.schedules" must be an array.');
  }
  if (!Array.isArray(data.tasks)) {
    errors.push('"data.tasks" must be an array.');
  }
  if (data.settings !== undefined && !Array.isArray(data.settings)) {
    errors.push('"data.settings" must be an array when provided.');
  }

  if (errors.length > 0) {
    return { valid: false, errors, normalized: null };
  }

  const seenScheduleDates = new Set();
  const scheduleById = new Map();
  const normalizedSchedules = [];

  data.schedules.forEach((sched, idx) => {
    if (!sched || typeof sched !== 'object') {
      errors.push(`Schedule at index ${idx} must be an object.`);
      return;
    }
    if (!isValidDateString(sched.schedule_date)) {
      errors.push(`Schedule at index ${idx} has invalid schedule_date: "${sched.schedule_date}".`);
      return;
    }
    if (seenScheduleDates.has(sched.schedule_date)) {
      errors.push(`Duplicate schedule_date "${sched.schedule_date}" found in backup.`);
      return;
    }
    seenScheduleDates.add(sched.schedule_date);

    const record = {
      id: typeof sched.id === 'string' && sched.id.trim() ? sched.id.trim() : null,
      schedule_date: sched.schedule_date,
      review_completed: Boolean(sched.review_completed),
    };
    if (record.id) {
      scheduleById.set(record.id, record);
    }
    normalizedSchedules.push(record);
  });

  const normalizedTasks = [];
  data.tasks.forEach((task, idx) => {
    if (!task || typeof task !== 'object') {
      errors.push(`Task at index ${idx} must be an object.`);
      return;
    }
    const title = typeof task.title === 'string' ? task.title.trim() : '';
    if (!title) {
      errors.push(`Task at index ${idx} is missing a non-empty title.`);
      return;
    }
    if (!VALID_TASK_STATUSES.has(task.status)) {
      errors.push(
        `Task "${title}" at index ${idx} has invalid status "${task.status}". Allowed: PENDING, COMPLETED, MISSED.`
      );
      return;
    }

    const scheduleDate =
      typeof task.schedule_date === 'string' && isValidDateString(task.schedule_date)
        ? task.schedule_date
        : scheduleById.get(task.schedule_id)?.schedule_date || null;

    if (!scheduleDate) {
      errors.push(
        `Task "${title}" at index ${idx} does not reference a valid schedule in the backup.`
      );
      return;
    }

    const position =
      Number.isInteger(task.position) && task.position >= 0 ? task.position : idx;

    normalizedTasks.push({
      id: typeof task.id === 'string' && task.id.trim() ? task.id.trim() : null,
      schedule_id: typeof task.schedule_id === 'string' ? task.schedule_id.trim() : null,
      schedule_date: scheduleDate,
      title,
      description: typeof task.description === 'string' ? task.description : '',
      status: task.status,
      position,
    });
  });

  const normalizedSettings = [];
  const rawSettings = Array.isArray(data.settings) ? data.settings : [];
  const seenSettingKeys = new Set();

  rawSettings.forEach((item, idx) => {
    if (!item || typeof item !== 'object') {
      errors.push(`Setting at index ${idx} must be an object.`);
      return;
    }
    const key = typeof item.setting_key === 'string' ? item.setting_key.trim() : '';
    if (!key) {
      errors.push(`Setting at index ${idx} is missing a valid setting_key.`);
      return;
    }
    if (seenSettingKeys.has(key)) {
      errors.push(`Duplicate setting_key "${key}" found in backup.`);
      return;
    }
    seenSettingKeys.add(key);

    normalizedSettings.push({
      setting_key: key,
      setting_value: item.setting_value ?? {},
    });
  });

  if (errors.length > 0) {
    return { valid: false, errors, normalized: null };
  }

  return {
    valid: true,
    errors: [],
    normalized: {
      schedules: normalizedSchedules,
      tasks: normalizedTasks,
      settings: normalizedSettings,
    },
  };
}

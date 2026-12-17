export const APP_TIMEZONE = 'Asia/Kolkata';

const istDateFormatter = new Intl.DateTimeFormat('en-CA', {
  timeZone: APP_TIMEZONE,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const istHourFormatter = new Intl.DateTimeFormat('en-US', {
  timeZone: APP_TIMEZONE,
  hour: 'numeric',
  hour12: false,
});

/**
 * Returns today's calendar date (YYYY-MM-DD) in Asia/Kolkata timezone.
 */
export function getTodayIST(referenceDate = new Date()) {
  return istDateFormatter.format(referenceDate);
}

/**
 * Returns tomorrow's calendar date (YYYY-MM-DD) in Asia/Kolkata timezone.
 */
export function getTomorrowIST(referenceDate = new Date()) {
  return addDaysToDateString(getTodayIST(referenceDate), 1);
}

/**
 * Validates that a string is a real YYYY-MM-DD calendar date.
 */
export function isValidDateString(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return false;
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  return (
    utc.getUTCFullYear() === year &&
    utc.getUTCMonth() === month - 1 &&
    utc.getUTCDate() === day
  );
}

/**
 * Adds a signed integer number of calendar days to a YYYY-MM-DD string.
 */
export function addDaysToDateString(dateStr, deltaDays) {
  if (!isValidDateString(dateStr)) {
    throw new Error(`Invalid date string: ${dateStr}`);
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day + deltaDays));
  const y = utc.getUTCFullYear();
  const m = String(utc.getUTCMonth() + 1).padStart(2, '0');
  const d = String(utc.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/**
 * Returns an ordered array of YYYY-MM-DD strings covering `days` calendar days ending at `endDateStr`.
 */
export function getPastDateStrings(days = 30, endDateStr = getTodayIST()) {
  const result = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    result.push(addDaysToDateString(endDateStr, -offset));
  }
  return result;
}

/**
 * Formats YYYY-MM-DD into a human-friendly display date (e.g., "Thu, Dec 17, 2026").
 */
export function formatDisplayDate(dateStr) {
  if (!isValidDateString(dateStr)) return dateStr || '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(utcDate);
}

/**
 * Formats YYYY-MM-DD into compact label (e.g., "Dec 17").
 */
export function formatShortDate(dateStr) {
  if (!isValidDateString(dateStr)) return dateStr || '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
  }).format(utcDate);
}

/**
 * Returns the weekday short name (e.g., "Mon") for a YYYY-MM-DD string.
 */
export function getWeekdayShort(dateStr) {
  if (!isValidDateString(dateStr)) return '';
  const [year, month, day] = dateStr.split('-').map(Number);
  const utcDate = new Date(Date.UTC(year, month - 1, day, 12, 0, 0));
  return new Intl.DateTimeFormat('en-US', {
    timeZone: 'UTC',
    weekday: 'short',
  }).format(utcDate);
}

/**
 * Returns the Monday YYYY-MM-DD date string for the week containing `dateStr`.
 */
export function getWeekStartDateString(dateStr) {
  if (!isValidDateString(dateStr)) {
    throw new Error(`Invalid date string: ${dateStr}`);
  }
  const [year, month, day] = dateStr.split('-').map(Number);
  const utc = new Date(Date.UTC(year, month - 1, day));
  const dayOfWeek = utc.getUTCDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const diffToMonday = dayOfWeek === 0 ? -6 : 1 - dayOfWeek;
  return addDaysToDateString(dateStr, diffToMonday);
}

/**
 * Returns a contextual greeting based on current hour in Asia/Kolkata.
 */
export function getGreetingIST(referenceDate = new Date()) {
  const hourStr = istHourFormatter.format(referenceDate);
  const hour = Number(hourStr) % 24;
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export function isPastDate(dateStr, todayStr = getTodayIST()) {
  return isValidDateString(dateStr) && dateStr < todayStr;
}

export function isTodayDate(dateStr, todayStr = getTodayIST()) {
  return isValidDateString(dateStr) && dateStr === todayStr;
}

export function isFutureDate(dateStr, todayStr = getTodayIST()) {
  return isValidDateString(dateStr) && dateStr > todayStr;
}

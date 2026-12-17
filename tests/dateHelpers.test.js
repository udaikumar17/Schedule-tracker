import { describe, expect, it } from 'vitest';
import {
  addDaysToDateString,
  getGreetingIST,
  getPastDateStrings,
  getTodayIST,
  getTomorrowIST,
  getWeekStartDateString,
  isFutureDate,
  isPastDate,
  isTodayDate,
  isValidDateString,
} from '../src/utils/dateHelpers.js';

describe('dateHelpers (Asia/Kolkata boundaries)', () => {
  it('computes today and tomorrow in Asia/Kolkata accurately across UTC midnight boundary', () => {
    // 2026-12-17T20:00:00Z is 2026-12-18 01:30:00 IST
    const utcEvening = new Date('2026-12-17T20:00:00.000Z');
    expect(getTodayIST(utcEvening)).toBe('2026-12-18');
    expect(getTomorrowIST(utcEvening)).toBe('2026-12-19');
  });

  it('validates YYYY-MM-DD calendar strings', () => {
    expect(isValidDateString('2026-12-17')).toBe(true);
    expect(isValidDateString('2026-02-29')).toBe(false); // 2026 is not leap year
    expect(isValidDateString('2026-13-01')).toBe(false);
    expect(isValidDateString('17-12-2026')).toBe(false);
  });

  it('adds days cleanly across month and year boundaries', () => {
    expect(addDaysToDateString('2026-12-31', 1)).toBe('2027-01-01');
    expect(addDaysToDateString('2026-01-01', -1)).toBe('2025-12-31');
  });

  it('returns exact 30 chronological calendar days ending at reference date', () => {
    const days = getPastDateStrings(30, '2026-12-17');
    expect(days).toHaveLength(30);
    expect(days[0]).toBe('2026-11-18');
    expect(days[29]).toBe('2026-12-17');
  });

  it('computes Monday week start correctly', () => {
    // 2026-12-17 is Thursday -> Monday is 2026-12-14
    expect(getWeekStartDateString('2026-12-17')).toBe('2026-12-14');
    // 2026-12-20 is Sunday -> Monday is 2026-12-14
    expect(getWeekStartDateString('2026-12-20')).toBe('2026-12-14');
  });

  it('classifies past, today, and future dates', () => {
    expect(isPastDate('2026-12-16', '2026-12-17')).toBe(true);
    expect(isTodayDate('2026-12-17', '2026-12-17')).toBe(true);
    expect(isFutureDate('2026-12-18', '2026-12-17')).toBe(true);
  });

  it('computes IST greeting based on Asia/Kolkata clock', () => {
    // 03:00 UTC = 08:30 IST -> Good morning
    expect(getGreetingIST(new Date('2026-12-17T03:00:00.000Z'))).toBe('Good morning');
    // 08:00 UTC = 13:30 IST -> Good afternoon
    expect(getGreetingIST(new Date('2026-12-17T08:00:00.000Z'))).toBe('Good afternoon');
    // 14:00 UTC = 19:30 IST -> Good evening
    expect(getGreetingIST(new Date('2026-12-17T14:00:00.000Z'))).toBe('Good evening');
  });
});

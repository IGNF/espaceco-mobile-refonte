import { describe, expect, it } from 'vitest';

import { formatDate, formatDateTime, formatDurationFromMs, formatTime } from '@/shared/utils/date';

// The dates are built with the local time zone, as the functions format them:
// the result is the same on every machine.

describe('formatDate', () => {
  it('formats a date as dd/mm/yyyy', () => {
    const date = new Date(2024, 0, 5, 9, 3, 7);

    expect(formatDate(date)).toBe('05/01/2024');
  });
});

describe('formatTime', () => {
  it('formats a time as hh:mm:ss on 24 hours', () => {
    const date = new Date(2024, 0, 5, 21, 3, 7);

    expect(formatTime(date)).toBe('21:03:07');
  });
});

describe('formatDateTime', () => {
  it('joins the date and the time', () => {
    const date = new Date(2024, 0, 5, 9, 3, 7);

    expect(formatDateTime(date)).toBe('05/01/2024 09:03:07');
  });
});

describe('formatDurationFromMs', () => {
  it('formats a duration in minutes, rounded to the nearest minute', () => {
    expect(formatDurationFromMs(5 * 60000)).toBe('5 min');
    expect(formatDurationFromMs(90000)).toBe('2 min');
  });

  it('shows "< 1 min" for less than half a minute', () => {
    expect(formatDurationFromMs(20000)).toBe('< 1 min');
    expect(formatDurationFromMs(0)).toBe('< 1 min');
  });

  it('formats a duration of more than one hour in hours and minutes', () => {
    expect(formatDurationFromMs(95 * 60000)).toBe('1 h 35 min');
    expect(formatDurationFromMs(2 * 60 * 60000)).toBe('2 h 0 min');
  });
});

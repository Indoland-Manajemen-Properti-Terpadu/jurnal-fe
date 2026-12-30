import { describe, expect, it } from 'vitest';
import { getMonthRange, getMonthToDate } from './monthRange';

describe('month ranges', () => {
  it('covers whole months across a year boundary', () => {
    expect(getMonthRange(new Date(2027, 0, 15), 1)).toEqual({
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });
  });

  it('compares the same days of the previous month', () => {
    expect(getMonthToDate(new Date(2026, 11, 15)).previous).toEqual({
      startDate: '2026-11-01',
      endDate: '2026-11-15',
    });
  });

  it('compares a full month with a full month and clamps missing days', () => {
    expect(getMonthToDate(new Date(2027, 1, 28)).previous.endDate).toBe('2027-01-31');
    expect(getMonthToDate(new Date(2027, 2, 30)).previous.endDate).toBe('2027-02-28');
  });
});

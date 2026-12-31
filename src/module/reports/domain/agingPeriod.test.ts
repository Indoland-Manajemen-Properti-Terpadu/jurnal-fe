import { agingDateOf, agingDateProblem, isAgingDate, jakartaToday } from './agingPeriod';

describe('agingPeriod', () => {
  it.each([
    ['this_month', '2026-12-31'],
    ['this_quarter', '2026-12-31'],
    ['this_year', '2026-12-31'],
    ['last_month', '2026-11-30'],
    ['last_year', '2025-12-31'],
  ] as const)('%s ends on %s', (preset, expected) => {
    expect(agingDateOf({ preset, date: '2020-01-01' }, '2026-12-31')).toBe(expected);
  });

  it('crosses the year and knows a leap February', () => {
    expect(agingDateOf({ preset: 'last_month', date: null }, '2027-01-05')).toBe('2026-12-31');
    expect(agingDateOf({ preset: 'last_month', date: null }, '2028-03-31')).toBe('2028-02-29');
  });

  it('keeps the chosen date of another date, also an empty one', () => {
    expect(agingDateOf({ preset: 'custom', date: '2026-11-05' }, '2026-12-31')).toBe('2026-11-05');
    expect(agingDateOf({ preset: 'custom', date: null }, '2026-12-31')).toBeNull();
  });

  it('refuses an empty, future or unfinished date', () => {
    expect(agingDateProblem(null, '2026-12-31')).toBe('required');
    expect(agingDateProblem('2027-01-01', '2026-12-31')).toBe('future');
    expect(agingDateProblem('2026-12-31', '2026-12-31')).toBeNull();
    expect(isAgingDate('0202-11-05', '2026-12-31')).toBe(false);
    expect(isAgingDate('2026-11-05', '2026-12-31')).toBe(true);
  });

  it('reads today in Jakarta', () => {
    vi.useFakeTimers({ now: new Date('2026-12-31T18:00:00Z') });
    expect(jakartaToday()).toBe('2027-01-01');
    vi.useRealTimers();
  });
});

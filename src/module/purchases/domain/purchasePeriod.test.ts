import { describe, expect, it } from 'vitest';
import { periodFromUrl, purchasePeriodDates } from './purchasePeriod';

describe('purchase period', () => {
  const now = new Date('2026-12-28T03:00:00.000Z');

  it('includes future document dates through the end of the month, quarter and year', () => {
    expect(purchasePeriodDates('this_month', now)).toEqual({
      startDate: '2026-12-01',
      endDate: '2026-12-31',
    });
    expect(purchasePeriodDates('this_quarter', now)).toEqual({
      startDate: '2026-10-01',
      endDate: '2026-12-31',
    });
    expect(purchasePeriodDates('this_year', now)).toEqual({
      startDate: '2026-01-01',
      endDate: '2026-12-31',
    });
  });

  it('crosses year boundaries and reads a custom period from the URL', () => {
    expect(purchasePeriodDates('last_month', new Date('2026-01-03T00:00:00Z'))).toEqual({
      startDate: '2025-12-01',
      endDate: '2025-12-31',
    });
    expect(purchasePeriodDates('last_year', now)).toEqual({
      startDate: '2025-01-01',
      endDate: '2025-12-31',
    });
    expect(
      periodFromUrl(new URLSearchParams('period=custom&startDate=2025-01-01&endDate=2025-03-31'))
    ).toEqual({
      period: 'custom',
      startDate: '2025-01-01',
      endDate: '2025-03-31',
    });
  });

  it('does not allow all dates on the overview', () => {
    expect(periodFromUrl(new URLSearchParams('period=all'), false).period).toBe('this_month');
  });

  it('normalizes reversed custom URL dates before requesting data', () => {
    expect(
      periodFromUrl(new URLSearchParams('period=custom&startDate=2026-12-31&endDate=2026-12-01'))
    ).toEqual({ period: 'custom', startDate: '2026-12-01', endDate: '2026-12-31' });
  });
});

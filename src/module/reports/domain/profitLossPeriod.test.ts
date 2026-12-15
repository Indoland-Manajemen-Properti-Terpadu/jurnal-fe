import { describe, expect, it } from 'vitest';
import { getProfitLossComparisonRange } from './profitLossPeriod';

const custom = { startDate: '', endDate: '' };
describe('PRO-163 calendar month comparison', () => {
  it('preserves rolling comparisons for other report consumers', () => {
    expect(
      getProfitLossComparisonRange(
        'previous_period',
        { startDate: '2026-12-01', endDate: '2026-12-04' },
        custom
      )
    ).toEqual({ startDate: '2026-11-27', endDate: '2026-11-30' });
  });
  it('matches the reference range of 1–4 November versus 1–4 October', () => {
    expect(
      getProfitLossComparisonRange(
        'previous_period',
        { startDate: '2026-11-01', endDate: '2026-11-04' },
        custom,
        true
      )
    ).toEqual({ startDate: '2026-10-01', endDate: '2026-10-04' });
  });
  it('compares complete months through the last day including leap years', () => {
    expect(
      getProfitLossComparisonRange(
        'previous_period',
        { startDate: '2024-03-01', endDate: '2024-03-31' },
        custom,
        true
      )
    ).toEqual({ startDate: '2024-02-01', endDate: '2024-02-29' });
  });
  it('preserves the same selected days for a partial month', () => {
    expect(
      getProfitLossComparisonRange(
        'previous_period',
        { startDate: '2026-12-01', endDate: '2026-12-15' },
        custom,
        true
      )
    ).toEqual({ startDate: '2026-11-01', endDate: '2026-11-15' });
  });
  it('leaves custom comparisons unchanged', () => {
    const range = { startDate: '2025-09-01', endDate: '2025-09-12' };
    expect(
      getProfitLossComparisonRange(
        'custom',
        { startDate: '2026-12-01', endDate: '2026-12-15' },
        range
      )
    ).toEqual(range);
  });
});

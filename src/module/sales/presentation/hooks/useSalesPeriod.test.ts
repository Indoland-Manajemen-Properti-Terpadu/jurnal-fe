import { describe, expect, it } from 'vitest';
import { salesPeriodRange } from './useSalesPeriod';

describe('salesPeriodRange', () => {
  const now = new Date(2026, 11, 26);

  it('includes the last day of a running month, quarter and year', () => {
    expect(salesPeriodRange('month', now)).toEqual(['2026-12-01', '2026-12-31']);
    expect(salesPeriodRange('quarter', now)).toEqual(['2026-10-01', '2026-12-31']);
    expect(salesPeriodRange('year', now)).toEqual(['2026-01-01', '2026-12-31']);
  });

  it('crosses year boundaries for previous periods', () => {
    const january = new Date(2026, 0, 3);
    expect(salesPeriodRange('lastMonth', january)).toEqual(['2025-12-01', '2025-12-31']);
    expect(salesPeriodRange('lastYear', january)).toEqual(['2025-01-01', '2025-12-31']);
  });
});

import { describe, expect, it } from 'vitest';
import { getAxisMax } from './dashboardAxis';

describe('getAxisMax', () => {
  it('rounds the axis up to four even steps', () => {
    expect(getAxisMax(488_300_000)).toBe(600_000_000);
    expect(getAxisMax(1_950_000_000)).toBe(2_000_000_000);
  });

  it('keeps an already even maximum and never drops below the data', () => {
    expect(getAxisMax(400)).toBe(400);
    [1, 7, 99, 1234, 87_654_321].forEach((max) =>
      expect(getAxisMax(max)).toBeGreaterThanOrEqual(max)
    );
  });

  it('stays positive without data', () => {
    expect(getAxisMax(0)).toBe(4);
  });
});

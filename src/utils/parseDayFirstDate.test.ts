import { describe, expect, it } from 'vitest';
import { parseDayFirstDate } from './parseDayFirstDate';

describe('parseDayFirstDate', () => {
  it('reads typed dates as day/month/year', () => {
    const date = parseDayFirstDate('05/11/2026');
    expect(parseDayFirstDate('05-11-2026')?.getTime()).toBe(date?.getTime());
    expect(date?.getFullYear()).toBe(2026);
    expect(date?.getMonth()).toBe(10);
    expect(date?.getDate()).toBe(5);
  });

  it('rejects invalid or ambiguous date text', () => {
    expect(parseDayFirstDate('31/02/2026')).toBeNull();
    expect(parseDayFirstDate('11/05/26')).toBeNull();
    expect(parseDayFirstDate('2026-11-05')).toBeNull();
  });
});

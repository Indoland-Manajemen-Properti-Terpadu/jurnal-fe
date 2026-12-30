import { describe, expect, it } from 'vitest';
import { parseAssetDate } from './parseAssetDate';

describe('parseAssetDate', () => {
  it('reads typed dates as day/month/year', () => {
    const date = parseAssetDate('05/11/2026');
    expect(parseAssetDate('05-11-2026')?.getTime()).toBe(date?.getTime());
    expect(date?.getFullYear()).toBe(2026);
    expect(date?.getMonth()).toBe(10);
    expect(date?.getDate()).toBe(5);
  });

  it('rejects invalid or ambiguous date text', () => {
    expect(parseAssetDate('31/02/2026')).toBeNull();
    expect(parseAssetDate('11/05/26')).toBeNull();
    expect(parseAssetDate('2026-11-05')).toBeNull();
  });
});

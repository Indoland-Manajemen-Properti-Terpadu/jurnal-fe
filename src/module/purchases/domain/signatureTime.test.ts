import { describe, expect, it } from 'vitest';
import { formatSignatureTime } from './signatureTime';

describe('formatSignatureTime', () => {
  it('keeps the production API WIB string readable', () => {
    expect(formatSignatureTime('7 Des 2026, 14:00 WIB', 'id')).toBe('7 Des 2026, 14:00 WIB');
  });

  it('formats an ISO timestamp in Jakarta time', () => {
    expect(formatSignatureTime('2026-12-07T07:00:00Z', 'id')).toContain('14.00');
  });
});

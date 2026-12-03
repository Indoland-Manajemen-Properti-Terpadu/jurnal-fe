import { composeWarranty, parseWarranty } from '@/module/purchases/domain/quoteDefaults';

describe('quote warranty value and unit', () => {
  it('reads a numeric warranty and its unit', () => {
    expect(parseWarranty('12 bulan')).toEqual({ value: 12, unit: 'month', legacy: '' });
    expect(parseWarranty('2 Tahun')).toEqual({ value: 2, unit: 'year', legacy: '' });
    expect(parseWarranty('30 hari')).toEqual({ value: 30, unit: 'day', legacy: '' });
  });

  it('keeps old free text so editing does not lose it', () => {
    expect(parseWarranty('Garansi pabrik 1 tahun')).toEqual({
      value: '',
      unit: 'month',
      legacy: 'Garansi pabrik 1 tahun',
    });
    expect(parseWarranty('')).toEqual({ value: '', unit: 'month', legacy: '' });
  });

  it('writes one value and unit, or keeps the old text when there is no value', () => {
    const form = { warrantyValue: '' as const, warrantyUnit: 'month' as const, warrantyLegacy: '' };
    expect(composeWarranty(form)).toBe('');
    form.warrantyLegacy = 'Garansi pabrik 1 tahun';
    expect(composeWarranty(form)).toBe('Garansi pabrik 1 tahun');
    expect(composeWarranty({ ...form, warrantyValue: 6, warrantyUnit: 'year' })).toBe('6 tahun');
  });
});

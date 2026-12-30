import { describe, expect, it } from 'vitest';
import { billSummaryTaxLabel } from './billSummaryTaxLabel';

describe('billSummaryTaxLabel', () => {
  it('does not repeat a rate already included in the tax name', () => {
    expect(billSummaryTaxLabel('PPN 11%', 11, 'id')).toBe('PPN 11%');
  });

  it('recognizes equivalent decimal formatting in the tax name', () => {
    expect(billSummaryTaxLabel('PPN 11,0%', 11, 'id')).toBe('PPN 11%');
  });

  it('translates the standard Indonesian VAT label for English readers', () => {
    expect(billSummaryTaxLabel('PPN 11%', 11, 'en')).toBe('VAT 11%');
  });

  it('adds the rate when the tax name has no rate', () => {
    expect(billSummaryTaxLabel('PPN', 11, 'id')).toBe('PPN 11%');
  });
});

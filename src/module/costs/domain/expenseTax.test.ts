import { describe, expect, it } from 'vitest';
import {
  buildExpenseTaxSelectors,
  configuredExpensePphLabel,
  configuredExpensePpnLabel,
  findConfiguredExpensePph,
  findConfiguredExpensePpn,
  findConfiguredExpenseTaxes,
} from './expenseTax';

describe('expense tax options', () => {
  it('offers registered PPN even when its account comes from the default mapping', () => {
    expect(
      buildExpenseTaxSelectors([{ id: 'ppn-11', name: 'PPN 11%', rate: 11, purchaseAccount: null }])
    ).toEqual({
      ppnOptions: [{ value: 'ppn-11', label: 'PPN 11% (+11%)' }],
      additionalTaxOptions: [],
      hasPpnTax: true,
      hasAdditionalTax: false,
    });
  });

  it('distinguishes tax kinds using the saved flag and falls back to legacy names', () => {
    const tax = findConfiguredExpensePpn([
      { id: 'other-11', name: 'PPN', rate: 11, taxType: 'other' },
      { id: 'vat-10', name: 'PPN', rate: 10 },
      { id: 'ppn-11', name: 'PPN 11%', rate: 11 },
    ]);

    expect(tax).toEqual({ id: 'vat-10', name: 'PPN', rate: 10 });
    expect(
      findConfiguredExpenseTaxes(
        [
          { id: 'other-explicit', name: 'Pajak Jasa', rate: 4, taxType: 'other' },
          { id: 'vat-legacy', name: 'PPN 10%', rate: 10 },
        ],
        'other'
      ).map((configured) => configured.id)
    ).toEqual(['other-explicit']);
  });

  it('labels the configured rate without duplicating it', () => {
    expect(configuredExpensePpnLabel({ name: 'PPN 11%', rate: 11 })).toBe('PPN 11%');
    expect(configuredExpensePpnLabel({ name: 'VAT', rate: 11 })).toBe('VAT 11%');
  });

  it('offers only Other entries and keeps legacy PPh records in that selector', () => {
    const taxes = findConfiguredExpensePph([
      { id: 'pph-23', name: 'PPh 23', rate: 2, purchaseAccount: { id: 'tax-payable' } },
      {
        id: 'other-service',
        name: 'Pajak Jasa',
        rate: 4,
        taxType: 'other',
        purchaseAccount: { id: 'tax-payable' },
      },
      { id: 'pph-no-account', name: 'PPh Final', rate: 4, purchaseAccount: null },
      { id: 'vat', name: 'PPN', rate: 11, purchaseAccount: { id: 'vat-input' } },
    ]);

    expect(taxes.map((tax) => tax.id)).toEqual(['pph-23', 'other-service', 'pph-no-account']);
    expect(configuredExpensePphLabel(taxes[0])).toBe('PPh 23 2%');
  });
});

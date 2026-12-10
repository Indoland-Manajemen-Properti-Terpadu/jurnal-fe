import { describe, expect, it } from 'vitest';
import {
  configuredExpensePphLabel,
  configuredExpensePpnLabel,
  findConfiguredExpensePph,
  findConfiguredExpensePpn,
} from './expenseTax';

describe('expense tax options', () => {
  it('offers only a configured PPN/VAT rate supported by the expense API', () => {
    const tax = findConfiguredExpensePpn([
      { id: 'pph-11', name: 'PPh', rate: 11 },
      { id: 'vat-10', name: 'PPN', rate: 10 },
      { id: 'ppn-11', name: 'PPN 11%', rate: 11 },
    ]);

    expect(tax).toEqual({ id: 'ppn-11', name: 'PPN 11%', rate: 11 });
  });

  it('labels the configured rate without duplicating it', () => {
    expect(configuredExpensePpnLabel({ name: 'PPN 11%', rate: 11 })).toBe('PPN 11%');
    expect(configuredExpensePpnLabel({ name: 'VAT', rate: 11 })).toBe('VAT 11%');
  });

  it('offers only PPh entries with configured rates, including taxes using the default mapped account', () => {
    const taxes = findConfiguredExpensePph([
      { id: 'pph-23', name: 'PPh 23', rate: 2, purchaseAccount: { id: 'tax-payable' } },
      { id: 'pph-no-account', name: 'PPh Final', rate: 4, purchaseAccount: null },
      { id: 'vat', name: 'PPN', rate: 11, purchaseAccount: { id: 'vat-input' } },
    ]);

    expect(taxes.map((tax) => tax.id)).toEqual(['pph-23', 'pph-no-account']);
    expect(configuredExpensePphLabel(taxes[0])).toBe('PPh 23 2%');
  });
});

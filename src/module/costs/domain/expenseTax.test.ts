import { describe, expect, it } from 'vitest';
import { configuredExpensePpnLabel, findConfiguredExpensePpn } from './expenseTax';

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
});

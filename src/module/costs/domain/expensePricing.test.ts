import { describe, expect, it } from 'vitest';
import type { ExpenseDraftInput } from '@/module/costs/domain/expense';
import { toExpenseDraftApiInput, toExpenseDraftPreviewApiInput } from './expensePricing';

const expenseInput = (gross: number, ppnTax = 'vat-11'): ExpenseDraftInput => ({
  vendor: 'contact-1',
  transactionDate: '2026-12-08',
  vendorInvoiceNumber: '',
  payLater: true,
  dueDate: '2026-12-22',
  paidDirect: null,
  lines: [
    {
      category: 'Listrik',
      description: 'Tagihan',
      gross,
      account: 'account-1',
      ppnTax,
      pphTax: '',
    },
  ],
  taxInvoiceNumber: '',
  memo: '',
  tags: ['tag-1'],
});

describe('expense price input mapping', () => {
  it('converts a pre-tax bill amount to the inclusive amount accepted by the expense API', () => {
    const result = toExpenseDraftApiInput(expenseInput(100), false, [
      { id: 'vat-11', name: 'PPN', rate: 11 },
    ]);

    expect(result.lines[0].gross).toBe(111);
  });

  it('keeps tax-inclusive amounts and non-taxable lines unchanged', () => {
    expect(
      toExpenseDraftApiInput(expenseInput(111), true, [{ id: 'vat-11', name: 'PPN', rate: 11 }])
        .lines[0].gross
    ).toBe(111);
    expect(toExpenseDraftApiInput(expenseInput(100, ''), false).lines[0].gross).toBe(100);
  });

  it('uses the configured PPN rate for inclusive conversion', () => {
    expect(
      toExpenseDraftApiInput(expenseInput(100), false, [{ id: 'vat-11', name: 'PPN', rate: 12.5 }])
        .lines[0].gross
    ).toBe(112.5);
  });

  it('uses the configured DPP fraction when converting an exclusive price', () => {
    expect(
      toExpenseDraftApiInput(expenseInput(100), false, [
        { id: 'vat-11', name: 'PPN 12%', rate: 12, dppNumerator: 11, dppDenominator: 12 },
      ]).lines[0].gross
    ).toBe(111);
  });

  it('uses the same price mapping for the server preview', () => {
    const result = toExpenseDraftPreviewApiInput(
      { lines: [{ gross: 100, ppnTax: 'vat-11', pphTax: '' }] },
      false,
      [{ id: 'vat-11', name: 'PPN', rate: 11 }]
    );

    expect(result.lines[0].gross).toBe(111);
  });

  it('preserves selected tag ids while converting line prices', () => {
    expect(toExpenseDraftApiInput(expenseInput(100), false).tags).toEqual(['tag-1']);
  });
});

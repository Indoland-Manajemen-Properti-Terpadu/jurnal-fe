import { describe, expect, it } from 'vitest';
import type { ExpenseDraftInput } from '@/module/costs/domain/expense';
import { toExpenseDraftApiInput, toExpenseDraftPreviewApiInput } from './expensePricing';

const expenseInput = (gross: number, ppn = true): ExpenseDraftInput => ({
  vendor: 'contact-1',
  transactionDate: '2026-12-08',
  vendorInvoiceNumber: '',
  payLater: true,
  dueDate: '2026-12-22',
  paidDirect: null,
  lines: [{ category: 'Listrik', description: 'Tagihan', gross, account: 'account-1', ppn }],
  withholdingTaxId: '',
  taxInvoiceNumber: '',
  memo: '',
  tags: ['tag-1'],
});

describe('expense price input mapping', () => {
  it('converts a pre-tax bill amount to the inclusive amount accepted by the expense API', () => {
    const result = toExpenseDraftApiInput(expenseInput(100), false);

    expect(result.lines[0].gross).toBe(111);
  });

  it('keeps tax-inclusive amounts and non-taxable lines unchanged', () => {
    expect(toExpenseDraftApiInput(expenseInput(111), true).lines[0].gross).toBe(111);
    expect(toExpenseDraftApiInput(expenseInput(100, false), false).lines[0].gross).toBe(100);
  });

  it('uses the same price mapping for the server preview', () => {
    const result = toExpenseDraftPreviewApiInput(
      { lines: [{ gross: 100, ppn: true }], withholdingTaxId: '' },
      false
    );

    expect(result.lines[0].gross).toBe(111);
  });

  it('preserves selected tag ids while converting line prices', () => {
    expect(toExpenseDraftApiInput(expenseInput(100), false).tags).toEqual(['tag-1']);
  });
});

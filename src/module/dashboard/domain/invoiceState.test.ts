import { expect, it } from 'vitest';
import { getInvoiceState } from './invoiceState';

it.each([
  ['DRAFT', 0, 100, 'draft'],
  ['VOID', 0, 100, 'void'],
  ['PAID', 100, 0, 'paid'],
  ['UNPAID', 0, 100, 'unpaid'],
  ['OVERDUE', 40, 60, 'partial'],
  ['PUBLISHED', 100, 0, 'paid'],
  // Missing amounts are mapped to 0 and must not read as paid.
  ['UNPAID', 0, 0, 'unpaid'],
] as const)('%s with %d paid and %d left is %s', (status, paidAmount, remainingAmount, state) => {
  expect(getInvoiceState({ status, paidAmount, remainingAmount })).toBe(state);
});

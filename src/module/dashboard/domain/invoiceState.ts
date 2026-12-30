import type { SaleSummary } from './dashboardTypes';

export type InvoiceState = 'draft' | 'void' | 'paid' | 'partial' | 'unpaid';

/** Payment state shown beside an invoice, independent of the raw status wording. */
export const getInvoiceState = (
  sale: Pick<SaleSummary, 'status' | 'paidAmount' | 'remainingAmount'>
): InvoiceState => {
  if (sale.status === 'DRAFT') return 'draft';
  if (sale.status === 'VOID') return 'void';
  if (sale.status === 'PAID') return 'paid';
  if (sale.paidAmount <= 0) return 'unpaid';
  return sale.remainingAmount > 0 ? 'partial' : 'paid';
};

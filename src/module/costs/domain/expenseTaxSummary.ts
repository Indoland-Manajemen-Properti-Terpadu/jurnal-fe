import type { Expense } from './expense';

export type ExpenseTaxSummaryRow = {
  key: string;
  name: string;
  effect: 'add' | 'deduct';
  amount: number;
};

/** Group the tax snapshots shown on expense lines without changing saved invoice totals. */
export const expenseTaxSummary = (expense: Expense): ExpenseTaxSummaryRow[] => {
  const rows: ExpenseTaxSummaryRow[] = [];
  const add = (key: string, name: string, effect: 'add' | 'deduct', amount: number) => {
    if (!(amount > 0)) return;
    const existing = rows.find((row) => row.key === key && row.effect === effect);
    if (existing) existing.amount += amount;
    else rows.push({ key, name, effect, amount });
  };
  expense.items.forEach((item) => {
    add(item.ppnTax?.id ?? 'legacy-ppn', item.ppnTax?.name ?? 'PPN', 'add', item.taxAmount);
    add(
      item.withholdingTax?.id ?? 'legacy-withholding',
      item.withholdingTax?.name ?? 'Pajak tambahan',
      'deduct',
      item.expenseWithholdingAmount
    );
  });
  if (!rows.some((row) => row.effect === 'deduct')) {
    add(
      'document-withholding',
      expense.withholdingTaxCode || 'PPh dipotong',
      'deduct',
      expense.withholdingAmount
    );
  }
  return rows;
};

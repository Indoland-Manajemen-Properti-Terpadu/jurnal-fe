import { expect, it } from 'vitest';
import { buildPayablesOverview } from './partyBalances';

const vendors = [
  { id: 'a', name: 'Vendor A', count: 1, total: 100 },
  { id: 'b', name: 'Vendor B', count: 2, total: 300.3 },
];
const invoices = [
  { vendorId: 'a', dueDate: '2026-12-30', daysOverdue: 0, remainingAmount: 100 },
  { vendorId: 'b', dueDate: '2026-12-01', daysOverdue: 29, remainingAmount: 100.1 },
  { vendorId: 'b', dueDate: '2027-01-07', daysOverdue: 0, remainingAmount: 200.2 },
];

it('splits what is owed into overdue and due within seven days', () => {
  const view = buildPayablesOverview('2026-12-30', vendors, invoices, { amount: 400.3, count: 3 });
  expect(view.overdue).toEqual({ amount: 100.1, count: 1 });
  expect(view.dueSoon).toEqual({ amount: 100, count: 1 });
  expect(view.later).toEqual({ amount: 200.2, count: 1 });
  expect(view.total.amount).toBe(400.3);
});

it('lists the largest vendors first with their oldest delay', () => {
  const view = buildPayablesOverview(
    '2026-12-30',
    vendors,
    invoices,
    { amount: 400.3, count: 3 },
    1
  );
  expect(view.vendorCount).toBe(2);
  expect(view.topVendors).toEqual([{ ...vendors[1], overdueDays: 29 }]);
});

it('keeps what is overdue when the bills are not listed, and claims no due-soon figure', () => {
  const view = buildPayablesOverview(
    '2026-12-30',
    vendors,
    undefined,
    { amount: 400.3, count: 3 },
    3,
    100.1
  );
  expect(view.overdue).toEqual({ amount: 100.1 });
  expect(view.dueSoon).toBeUndefined();
  expect(view.later).toEqual({ amount: 300.2 });
});

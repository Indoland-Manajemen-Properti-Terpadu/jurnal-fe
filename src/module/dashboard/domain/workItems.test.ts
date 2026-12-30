import { expect, it } from 'vitest';
import type { SidebarBadgeCounts } from '@/module/approval-badges';
import { routes } from '@/router/routes';
import { getWorkItems } from './workItems';

const counts: SidebarBadgeCounts = {
  pendingChanges: 3,
  assetDecisions: 0,
  expenses: 7,
  budget: 0,
  warehouseStock: 0,
  transfers: 2,
  opname: 1,
  sales: { invoices: 10, quotes: 2, orders: 3, returns: 4 },
  purchases: { requests: 1, orders: 1, receipts: 1, bills: 1, payments: 1 },
  pettyCash: 0,
};

it('adds up the sidebar counts per module and leaves out modules without work', () => {
  expect(getWorkItems(counts).map(({ key, count }) => [key, count])).toEqual([
    ['sales', 19],
    ['purchases', 5],
    ['expenses', 7],
    ['inventory', 3],
    ['pendingChanges', 3],
  ]);
});

it('opens the inventory page that holds the work', () => {
  const path = (change: Partial<SidebarBadgeCounts>) =>
    getWorkItems({ ...counts, ...change }).find((item) => item.key === 'inventory')?.path;
  expect(path({ warehouseStock: 1 })).toBe(routes.inventory.warehouses);
  expect(path({})).toBe(routes.inventory.stockMovements);
  expect(path({ transfers: 0 })).toBe(routes.inventory.stockTake);
});

it('opens the sales list that holds the work', () => {
  const path = (sales: Partial<SidebarBadgeCounts['sales']>) =>
    getWorkItems({
      ...counts,
      sales: { invoices: 0, quotes: 0, orders: 0, returns: 0, ...sales },
    }).find((item) => item.key === 'sales')?.path;
  expect(path({ invoices: 1, quotes: 1 })).toBe(routes.sales.main);
  expect(path({ quotes: 1 })).toBe(routes.sales.quotations);
  expect(path({ orders: 1 })).toBe(routes.sales.orders);
  expect(path({ returns: 1 })).toBe(routes.sales.returns);
});

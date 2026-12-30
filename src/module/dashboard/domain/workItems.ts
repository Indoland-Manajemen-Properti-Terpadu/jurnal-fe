import type { SidebarBadgeCounts } from '@/module/approval-badges';
import { routes } from '@/router/routes';

export type WorkKey =
  | 'sales'
  | 'purchases'
  | 'expenses'
  | 'inventory'
  | 'pettyCash'
  | 'assets'
  | 'budget'
  | 'pendingChanges';

export type WorkItem = { key: WorkKey; count: number; path: string };

const sum = (values: number[]) => values.reduce((total, value) => total + value, 0);

const inventoryPath = (counts: SidebarBadgeCounts): string => {
  if (counts.warehouseStock > 0) return routes.inventory.warehouses;
  return counts.transfers > 0 ? routes.inventory.stockMovements : routes.inventory.stockTake;
};

const salesPath = ({ invoices, quotes, orders }: SidebarBadgeCounts['sales']): string => {
  if (invoices > 0) return routes.sales.main;
  if (quotes > 0) return routes.sales.quotations;
  return orders > 0 ? routes.sales.orders : routes.sales.returns;
};

/**
 * What waits for the signed-in user, per sidebar module. It reads the sidebar's own counts, which the
 * server already limits to this user's rights, so both always show the same totals.
 */
export const getWorkItems = (counts: SidebarBadgeCounts): WorkItem[] =>
  (
    [
      { key: 'sales', count: sum(Object.values(counts.sales)), path: salesPath(counts.sales) },
      {
        key: 'purchases',
        count: sum(Object.values(counts.purchases)),
        path: routes.purchases.main,
      },
      { key: 'expenses', count: counts.expenses, path: routes.costs.main },
      {
        key: 'inventory',
        count: sum([counts.warehouseStock, counts.transfers, counts.opname]),
        path: inventoryPath(counts),
      },
      { key: 'pettyCash', count: counts.pettyCash, path: routes.pettyCash.main },
      { key: 'assets', count: counts.assetDecisions, path: routes.assets.main },
      { key: 'budget', count: counts.budget, path: routes.budgeting.planning },
      { key: 'pendingChanges', count: counts.pendingChanges, path: routes.pendingChanges.main },
    ] satisfies WorkItem[]
  ).filter((item) => item.count > 0);

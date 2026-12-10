export interface SidebarBadgeCounts {
  pendingChanges: number;
  /** Write-off approvals plus pending assets this user may activate. */
  assetDecisions: number;
  expenses: number;
  budget: number;
  warehouseStock: number;
  transfers: number;
  opname: number;
  sales: {
    invoices: number;
    quotes: number;
    orders: number;
    returns: number;
  };
  purchases: {
    requests: number;
    orders: number;
    receipts: number;
    bills: number;
    payments: number;
  };
  pettyCash: number;
}

export const emptySidebarBadgeCounts: SidebarBadgeCounts = {
  pendingChanges: 0,
  assetDecisions: 0,
  expenses: 0,
  budget: 0,
  warehouseStock: 0,
  transfers: 0,
  opname: 0,
  sales: { invoices: 0, quotes: 0, orders: 0, returns: 0 },
  purchases: { requests: 0, orders: 0, receipts: 0, bills: 0, payments: 0 },
  pettyCash: 0,
};

export type InventoryNeedActionFilter = 'all' | 'longRunning' | 'overdue' | 'new';
export type InventoryNeedActionCategory = Exclude<InventoryNeedActionFilter, 'all'>;

export interface InventoryNeedActionAge {
  waitingSince?: string | null;
  overdue?: boolean;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export const inventoryNeedActionWaitingDays = (
  item: InventoryNeedActionAge,
  now = Date.now()
): number | null => {
  if (!item.waitingSince) return null;
  const timestamp = Date.parse(item.waitingSince);
  return Number.isFinite(timestamp) ? Math.max(0, Math.floor((now - timestamp) / DAY_MS)) : null;
};

export const inventoryNeedActionCategory = (
  item: InventoryNeedActionAge,
  now = Date.now()
): InventoryNeedActionCategory => {
  if (item.overdue) return 'overdue';
  const waitingDays = inventoryNeedActionWaitingDays(item, now);
  return waitingDays !== null && waitingDays > 7 ? 'longRunning' : 'new';
};

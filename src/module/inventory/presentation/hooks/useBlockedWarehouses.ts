import { useFrozenWarehouses } from './useOpnames';
import { ALL_ACTIVE_WAREHOUSES, useWarehouseList, useWarehouseRights } from './useWarehouses';

/** Count restrictions from either inventory counts or warehouse details when read access exists. */
export const useBlockedWarehouses = () => {
  const frozen = useFrozenWarehouses();
  const rights = useWarehouseRights();
  const warehouses = useWarehouseList(ALL_ACTIVE_WAREHOUSES, rights.read);
  const blocked = new Map(frozen);
  warehouses.data?.items.forEach((warehouse) => {
    if (warehouse.runningOpname) blocked.set(warehouse.id, warehouse.runningOpname);
  });
  return blocked;
};

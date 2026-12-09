import { useQuery } from '@tanstack/react-query';
import { useAuthQueryScope } from '@/lib/http/useAuthQueryScope';
import {
  fetchOpnameActionItems,
  fetchTransferActionItems,
  fetchWarehouseStockActionItems,
} from '@/module/approval-badges/infrastructure/inventoryActionItemsApi';

const REFRESH_MS = 30_000;

export const inventoryActionKeys = {
  warehouseStock: (subject: string) => ['approval-badges', subject, 'warehouse-stock'] as const,
  transfersPrefix: (subject: string) => ['approval-badges', subject, 'transfers'] as const,
  transfers: (subject: string, isSuperAdmin: boolean) =>
    [...inventoryActionKeys.transfersPrefix(subject), isSuperAdmin] as const,
  opnamesPrefix: (subject: string) => ['approval-badges', subject, 'opname'] as const,
  opnames: (subject: string, isSuperAdmin: boolean) =>
    [...inventoryActionKeys.opnamesPrefix(subject), isSuperAdmin] as const,
};

/** Low-stock products available to users with warehouse read access. */
export const useWarehouseStockActionItems = (enabled: boolean) => {
  const subject = useAuthQueryScope();
  return useQuery({
    queryKey: inventoryActionKeys.warehouseStock(subject),
    queryFn: fetchWarehouseStockActionItems,
    enabled,
    retry: false,
    refetchInterval: REFRESH_MS,
  });
};

/** Pending transfers available to the signed-in approver. */
export const useTransferActionItems = (enabled: boolean, isSuperAdmin: boolean) => {
  const subject = useAuthQueryScope();
  return useQuery({
    queryKey: inventoryActionKeys.transfers(subject, isSuperAdmin),
    queryFn: () => fetchTransferActionItems(isSuperAdmin),
    enabled,
    retry: false,
    refetchInterval: REFRESH_MS,
  });
};

/** Pending stock counts available to the signed-in approver. */
export const useOpnameActionItems = (enabled: boolean, isSuperAdmin: boolean) => {
  const subject = useAuthQueryScope();
  return useQuery({
    queryKey: inventoryActionKeys.opnames(subject, isSuperAdmin),
    queryFn: () => fetchOpnameActionItems(isSuperAdmin),
    enabled,
    retry: false,
    refetchInterval: REFRESH_MS,
  });
};

import apiClient from '@/lib/http/apiClient';
import {
  buildOpnameActionItems,
  buildTransferActionItems,
  buildWarehouseStockActionItems,
  type OpnameActionCandidate,
  type TransferActionCandidate,
  type WarehouseCandidate,
  type WarehouseStockCandidate,
} from '@/module/approval-badges/domain/inventoryActionItems';

const PAGE_SIZE = 100;
const NO_STORE_REQUEST = { adapter: 'fetch', fetchOptions: { cache: 'no-store' } } as const;
type Envelope<T> = { data: T };
type Page<T> = { results?: T[]; totalPages?: number };

const fetchAllPages = async <T>(path: string, params: Record<string, string | number>) => {
  const rows: T[] = [];
  let page = 1;
  let totalPages = 1;

  while (page <= totalPages) {
    const response = await apiClient.get<Envelope<Page<T>>>(path, {
      params: { ...params, page, limit: PAGE_SIZE },
      ...NO_STORE_REQUEST,
    });
    const result = response.data.data;
    const currentRows = result.results ?? [];
    rows.push(...currentRows);
    totalPages = Math.max(page, result.totalPages ?? page);
    if (currentRows.length === 0) break;
    page += 1;
  }

  return rows;
};

/** Pending transfers the signed-in user can decide, across all result pages. */
export const fetchTransferActionItems = async (isSuperAdmin = false) => {
  const transfers = await fetchAllPages<TransferActionCandidate>('/v1/stock/transfers', {
    status: 'PENDING_APPROVAL',
  });
  return buildTransferActionItems(transfers, isSuperAdmin);
};

/** Pending stock counts the signed-in user can decide, across all result pages. */
export const fetchOpnameActionItems = async (isSuperAdmin = false) => {
  const opnames = await fetchAllPages<OpnameActionCandidate>('/v1/stock/opnames', {
    status: 'pending_approval',
  });
  return buildOpnameActionItems(opnames, isSuperAdmin);
};

/** Products below their configured minimum across every active warehouse. */
export const fetchWarehouseStockActionItems = async () => {
  const warehouses = await fetchAllPages<WarehouseCandidate>('/v1/warehouses', {
    status: 'active',
  });
  const stocks = await Promise.all(
    warehouses.map(async (warehouse) => {
      const response = await apiClient.get<Envelope<{ items?: WarehouseStockCandidate[] }>>(
        `/v1/warehouses/${warehouse.id}/stock`,
        NO_STORE_REQUEST
      );
      return [warehouse.id, response.data.data.items ?? []] as const;
    })
  );

  return buildWarehouseStockActionItems(warehouses, new Map(stocks));
};

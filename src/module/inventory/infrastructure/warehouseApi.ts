import { isAxiosError } from 'axios';
import apiClient from '@/lib/http/apiClient';
import { toApiError } from '@/lib/http/apiError';
import type { MasterImportPreview, MasterImportResult } from '@/lib/http/masterImport';
import {
  sortBlockReasons,
  stockStatus,
  type AuditEntry,
  type BlockReason,
  type Warehouse,
  type WarehouseInput,
  type WarehouseStockItem,
  type WarehouseSummary,
} from '@/module/inventory/domain/warehouse';

const WAREHOUSES = '/v1/warehouses';
const WAREHOUSE_IMPORT = `${WAREHOUSES}/import`;

type Envelope<T> = { code?: number; message?: string; data: T };

interface PersonDto {
  id: string;
  name: string;
}

interface OpnameDto {
  id: string;
  number: string;
  date?: string;
  status?: string;
}

/**
 * What the service sends. The text fields are empty strings on a stored warehouse; the value and
 * the opname refs are missing when they do not apply or when the person may not see values.
 */
export interface WarehouseDto {
  id: string;
  code: string;
  name: string;
  address?: string | null;
  city?: string | null;
  postalCode?: string | null;
  phone?: string | null;
  notes?: string | null;
  picUser?: PersonDto | null;
  isDefault?: boolean | null;
  isActive?: boolean | null;
  runningOpname?: OpnameDto | null;
  lastOpname?: OpnameDto | null;
  itemCount?: number | null;
  inventoryValue?: number | null;
  canDelete?: boolean | null;
  codeLocked?: boolean | null;
  createdAt?: string;
  createdByUser?: PersonDto | null;
  summary?: { itemCount?: number; inventoryValue?: number | null; belowMinCount?: number };
}

interface ListDto {
  results?: WarehouseDto[] | null;
  page?: number;
  totalPages?: number;
  totalResults?: number;
  summary?: {
    totalCount?: number;
    activeCount?: number;
    itemCount?: number;
    inventoryValue?: number | null;
  };
}

interface StockItemDto {
  productId: string;
  name: string;
  sku?: string | null;
  unit?: string | null;
  quantity: number;
  minQty?: number | null;
  avgCost?: number | null;
  value?: number | null;
}

interface AuditDto {
  id: string;
  action?: string;
  createdAt: string;
  performedByUser?: PersonDto | null;
  changes?: { field: string; from?: unknown; to?: unknown }[];
}

export interface WarehouseListParams {
  search?: string;
  status?: 'active' | 'inactive';
  page?: number;
  limit?: number;
}

export interface WarehousePage {
  items: Warehouse[];
  page: number;
  totalPages: number;
  totalResults: number;
  summary: WarehouseSummary;
}

const saveTemplate = (
  response: { data: BlobPart; headers: Record<string, unknown> },
  filename: string
): void => {
  const contentType = String(
    response.headers['content-type'] ||
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  );
  const blob = new Blob([response.data], { type: contentType });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};

export const downloadWarehouseImportTemplate = async (): Promise<void> => {
  const response = await apiClient.get(`${WAREHOUSE_IMPORT}/template`, { responseType: 'blob' });
  saveTemplate(response, 'warehouses-template.xlsx');
};

export const previewWarehouseImport = async (file: File): Promise<MasterImportPreview> => {
  const formData = new FormData();
  formData.append('file', file);
  try {
    const { data } = await apiClient.post<{ data: MasterImportPreview }>(
      WAREHOUSE_IMPORT,
      formData
    );
    return data.data;
  } catch (error) {
    throw toApiError(error);
  }
};

export const commitWarehouseImport = async (
  file: File,
  previewToken: string
): Promise<MasterImportResult> => {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('previewToken', previewToken);
  try {
    const { data } = await apiClient.post<{ data: MasterImportResult }>(
      `${WAREHOUSES}/commit/import`,
      formData
    );
    return data.data;
  } catch (error) {
    throw toApiError(error);
  }
};

const text = (value: string | null | undefined) => value ?? '';

export const toWarehouse = (dto: WarehouseDto): Warehouse => ({
  id: dto.id,
  code: dto.code,
  name: dto.name,
  address: text(dto.address),
  city: text(dto.city),
  postalCode: text(dto.postalCode),
  phone: text(dto.phone),
  notes: text(dto.notes),
  picUser: dto.picUser ? { id: dto.picUser.id, name: dto.picUser.name } : null,
  isDefault: dto.isDefault === true,
  isActive: dto.isActive !== false,
  runningOpname: dto.runningOpname
    ? { id: dto.runningOpname.id, number: dto.runningOpname.number }
    : null,
  lastOpname:
    dto.lastOpname && dto.lastOpname.date
      ? { id: dto.lastOpname.id, number: dto.lastOpname.number, date: dto.lastOpname.date }
      : null,
  itemCount: dto.itemCount ?? dto.summary?.itemCount ?? 0,
  inventoryValue: dto.inventoryValue ?? dto.summary?.inventoryValue ?? null,
  belowMinCount: dto.summary?.belowMinCount ?? 0,
  canDelete: dto.canDelete === true,
  codeLocked: dto.codeLocked === true,
  createdAt: dto.createdAt ?? '',
  createdBy: dto.createdByUser ? { id: dto.createdByUser.id, name: dto.createdByUser.name } : null,
});

/** Only the filters that were chosen; the service refuses empty and unknown query values. */
export const toWarehouseQuery = (
  params: WarehouseListParams
): Record<string, string | number | boolean> => {
  const query: Record<string, string | number | boolean> = {};
  const search = params.search?.trim();
  if (search) query.q = search;
  if (params.status) query.status = params.status;
  if (params.page) query.page = params.page;
  if (params.limit) query.limit = params.limit;
  return query;
};

export const toStockItem = (dto: StockItemDto): WarehouseStockItem => {
  const minQty = dto.minQty ?? 0;
  return {
    productId: dto.productId,
    name: dto.name,
    sku: text(dto.sku),
    unit: text(dto.unit),
    quantity: dto.quantity,
    minQty,
    status: stockStatus(dto.quantity, minQty),
    avgCost: dto.avgCost ?? null,
    value: dto.value ?? null,
  };
};

const show = (value: unknown): string | null => {
  if (value === null || value === undefined || value === '') return null;
  return typeof value === 'string' ? value : String(value);
};

const toAudit = (dto: AuditDto): AuditEntry => ({
  id: dto.id,
  at: dto.createdAt,
  action: text(dto.action),
  userName: dto.performedByUser?.name ?? '',
  changes: (dto.changes ?? []).map((change) => ({
    field: change.field,
    from: show(change.from),
    to: show(change.to),
  })),
});

interface ReasonDto {
  code?: string;
  message?: string;
  opname?: { id?: string; number?: string; status?: string };
  transfers?: { id?: string; number?: string }[];
  itemCount?: number;
  /** Stock value of the warehouse; the service leaves it out (not 0) for roles without the value right. */
  inventoryValue?: number;
  value?: number;
  count?: number;
}

/**
 * Reads the refusal of a deactivation. The service's codes (confirmed by the backend on PRO-102,
 * 2026-11-24, and seen live): `IS_DEFAULT`, `HAS_STOCK` (`count`, and `inventoryValue` only for a
 * role that may see values), `OPEN_PO` (`count`), `RUNNING_OPNAME` (`opname`) and `OPEN_TRANSFER`
 * (`count` and `transfers`). A code is matched by name so an older spelling still lands on the
 * right reason, and anything unknown keeps the service's own sentence.
 */
export const toBlockReasons = (data: { reasons?: ReasonDto[] } | undefined): BlockReason[] => {
  const reasons = (data?.reasons ?? []).map((reason): BlockReason => {
    const code = (reason.code ?? '').toUpperCase();
    if (code === 'RUNNING_OPNAME' && reason.opname?.number) {
      return { kind: 'opname', number: reason.opname.number, id: reason.opname.id ?? '' };
    }
    if (code.includes('TRANSFER')) {
      const transfers = (reason.transfers ?? []).flatMap((transfer) =>
        transfer.id && transfer.number ? [{ id: transfer.id, number: transfer.number }] : []
      );
      return {
        kind: 'transfers',
        count: reason.count ?? (transfers.length > 0 ? transfers.length : null),
        transfers,
      };
    }
    if (code === 'IS_DEFAULT' || code.includes('DEFAULT')) return { kind: 'default' };
    if (code.includes('STOCK')) {
      return {
        kind: 'stock',
        itemCount: reason.itemCount ?? reason.count ?? null,
        // Absent for a role without the value right: shown as nothing, never as 0.
        value: reason.inventoryValue ?? reason.value ?? null,
      };
    }
    if (code === 'OPEN_PO' || code.includes('ORDER')) {
      return { kind: 'orders', count: reason.count ?? null };
    }
    return { kind: 'other', message: text(reason.message) };
  });
  return sortBlockReasons(reasons);
};

/** A deactivation the service refused, with every reason it gave. */
export class WarehouseBlockedError extends Error {
  readonly reasons: BlockReason[];
  constructor(reasons: BlockReason[]) {
    super('warehouse-blocked');
    this.name = 'WarehouseBlockedError';
    this.reasons = reasons;
  }
}

const call = async <T>(request: () => Promise<{ data: T }>): Promise<T> => {
  try {
    return (await request()).data;
  } catch (error) {
    throw toApiError(error);
  }
};

export const fetchWarehouses = async (params: WarehouseListParams = {}): Promise<WarehousePage> => {
  const body = await call(() =>
    apiClient.get<Envelope<ListDto>>(WAREHOUSES, { params: toWarehouseQuery(params) })
  );
  const list = body.data ?? {};
  const results = list.results ?? [];
  return {
    items: results.map(toWarehouse),
    page: list.page ?? 1,
    totalPages: list.totalPages ?? 0,
    totalResults: list.totalResults ?? 0,
    summary: {
      totalCount: list.summary?.totalCount ?? results.length,
      activeCount: list.summary?.activeCount ?? 0,
      itemCount: list.summary?.itemCount ?? 0,
      inventoryValue: list.summary?.inventoryValue ?? null,
    },
  };
};

export const fetchWarehouse = async (id: string): Promise<Warehouse> => {
  const body = await call(() => apiClient.get<Envelope<WarehouseDto>>(`${WAREHOUSES}/${id}`));
  return toWarehouse(body.data);
};

export const fetchWarehouseStock = async (id: string): Promise<WarehouseStockItem[]> => {
  const body = await call(() =>
    apiClient.get<Envelope<{ items?: StockItemDto[] }>>(`${WAREHOUSES}/${id}/stock`)
  );
  return (body.data.items ?? []).map(toStockItem);
};

export const fetchWarehouseAudit = async (id: string): Promise<AuditEntry[]> => {
  const body = await call(() =>
    apiClient.get<Envelope<{ results?: AuditDto[] }>>(`${WAREHOUSES}/${id}/audit-log`)
  );
  return (body.data.results ?? []).map(toAudit);
};

export interface PicOption {
  id: string;
  name: string;
}

export const fetchPicOptions = async (): Promise<PicOption[]> => {
  const body = await call(() => apiClient.get<Envelope<PicOption[]>>(`${WAREHOUSES}/pic-options`));
  return (body.data ?? []).map(({ id, name }) => ({ id, name }));
};

/** The body of a save: a blank code is left out so the service numbers a new warehouse itself. */
const toBody = (input: WarehouseInput) => {
  const { code, picUserId, ...rest } = input;
  return { ...rest, ...(code ? { code } : {}), ...(picUserId ? { picUserId } : {}) };
};

export const createWarehouse = async (input: WarehouseInput): Promise<Warehouse> => {
  const body = await call(() => apiClient.post<Envelope<WarehouseDto>>(WAREHOUSES, toBody(input)));
  return toWarehouse(body.data);
};

export const updateWarehouse = async (id: string, input: WarehouseInput): Promise<Warehouse> => {
  const body = await call(() =>
    apiClient.put<Envelope<WarehouseDto>>(`${WAREHOUSES}/${id}`, {
      ...toBody(input),
      picUserId: input.picUserId,
    })
  );
  return toWarehouse(body.data);
};

export const setDefaultWarehouse = async (id: string): Promise<void> => {
  await call(() => apiClient.patch(`${WAREHOUSES}/${id}/default`, {}));
};

export const setWarehouseActive = async (id: string, isActive: boolean): Promise<void> => {
  try {
    await apiClient.patch(`${WAREHOUSES}/${id}/status`, {
      status: isActive ? 'active' : 'inactive',
    });
  } catch (error) {
    if (isAxiosError(error) && error.response?.status === 409) {
      const data = (error.response.data as Envelope<{ reasons?: ReasonDto[] }> | undefined)?.data;
      const reasons = toBlockReasons(data);
      if (reasons.length > 0) throw new WarehouseBlockedError(reasons);
    }
    throw toApiError(error);
  }
};

export const setMinStock = async (
  id: string,
  productId: string,
  minQty: number
): Promise<WarehouseStockItem[]> => {
  const body = await call(() =>
    apiClient.put<Envelope<{ items?: StockItemDto[] }>>(`${WAREHOUSES}/${id}/min-stock`, {
      items: [{ productId, minQty }],
    })
  );
  return (body.data.items ?? []).map(toStockItem);
};

export const deleteWarehouse = async (id: string): Promise<void> => {
  await call(() => apiClient.delete(`${WAREHOUSES}/${id}`));
};

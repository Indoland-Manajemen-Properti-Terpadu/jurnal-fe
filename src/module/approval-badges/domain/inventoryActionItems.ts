export interface TransferActionCandidate {
  id: string;
  transactionNumber: string;
  transactionDate: string;
  createdAt?: string;
  from?: { name?: string | null } | null;
  to?: { name?: string | null } | null;
  status: string;
  canDecide?: boolean;
  createdByUser?: { name?: string | null } | null;
  pendingApprovers?: { roles?: { name: string }[] | null }[] | null;
}

export interface TransferActionItem {
  id: string;
  number: string;
  date: string;
  createdAt: string;
  fromName: string;
  toName: string;
  createdByName: string;
  waitingFor: string[];
}

export interface OpnameActionCandidate {
  id: string;
  number: string;
  status: string;
  date: string;
  submittedAt?: string | null;
  warehouse?: { name?: string | null } | null;
  progress?: { counted?: number; total?: number } | null;
  createdBy?: { name?: string | null } | null;
  canDecide?: boolean;
}

export interface OpnameActionItem {
  id: string;
  number: string;
  date: string;
  submittedAt: string;
  warehouseName: string;
  counted: number;
  total: number;
  createdByName: string;
}

export interface WarehouseCandidate {
  id: string;
  code: string;
  name: string;
  isActive?: boolean;
}

export interface WarehouseStockCandidate {
  productId: string;
  name: string;
  sku?: string | null;
  unit?: string | null;
  quantity: number;
  minQty?: number | null;
}

export interface WarehouseStockActionItem {
  key: string;
  warehouseId: string;
  warehouseCode: string;
  warehouseName: string;
  productId: string;
  productName: string;
  sku: string;
  unit: string;
  quantity: number;
  minQty: number;
}

/** Only transfers the signed-in approver can decide are actions; Super Admin may decide all. */
export const buildTransferActionItems = (
  transfers: readonly TransferActionCandidate[],
  isSuperAdmin: boolean
): TransferActionItem[] =>
  transfers
    .filter(
      (transfer) =>
        transfer.status === 'PENDING_APPROVAL' && (isSuperAdmin || transfer.canDecide === true)
    )
    .map((transfer) => ({
      id: transfer.id,
      number: transfer.transactionNumber,
      date: transfer.transactionDate,
      createdAt: transfer.createdAt ?? '',
      fromName: transfer.from?.name ?? '',
      toName: transfer.to?.name ?? '',
      createdByName: transfer.createdByUser?.name ?? '',
      waitingFor: [
        ...new Set(
          (transfer.pendingApprovers ?? [])
            .flatMap((step) => step.roles ?? [])
            .map((role) => role.name)
        ),
      ],
    }))
    .sort(
      (left, right) =>
        (left.createdAt || left.date).localeCompare(right.createdAt || right.date) ||
        left.number.localeCompare(right.number)
    );

/** Only counts the signed-in approver can decide are actions; Super Admin may decide all. */
export const buildOpnameActionItems = (
  opnames: readonly OpnameActionCandidate[],
  isSuperAdmin: boolean
): OpnameActionItem[] =>
  opnames
    .filter(
      (opname) =>
        opname.status === 'pending_approval' && (isSuperAdmin || opname.canDecide === true)
    )
    .map((opname) => ({
      id: opname.id,
      number: opname.number,
      date: opname.date,
      submittedAt: opname.submittedAt ?? opname.date,
      warehouseName: opname.warehouse?.name ?? '',
      counted: opname.progress?.counted ?? 0,
      total: opname.progress?.total ?? 0,
      createdByName: opname.createdBy?.name ?? '',
    }))
    .sort(
      (left, right) =>
        left.date.localeCompare(right.date) || left.number.localeCompare(right.number)
    );

/** A low-stock action is one product in one active warehouse, including zero when a minimum exists. */
export const buildWarehouseStockActionItems = (
  warehouses: readonly WarehouseCandidate[],
  stockByWarehouse: ReadonlyMap<string, readonly WarehouseStockCandidate[]>
): WarehouseStockActionItem[] =>
  warehouses
    .filter((warehouse) => warehouse.isActive !== false)
    .flatMap((warehouse) =>
      (stockByWarehouse.get(warehouse.id) ?? [])
        .filter((item) => {
          const minimum = item.minQty ?? 0;
          return minimum > 0 && item.quantity < minimum;
        })
        .map((item) => ({
          key: `${warehouse.id}:${item.productId}`,
          warehouseId: warehouse.id,
          warehouseCode: warehouse.code,
          warehouseName: warehouse.name,
          productId: item.productId,
          productName: item.name,
          sku: item.sku ?? '',
          unit: item.unit ?? '',
          quantity: item.quantity,
          minQty: item.minQty ?? 0,
        }))
    )
    .sort(
      (left, right) =>
        left.quantity / left.minQty - right.quantity / right.minQty ||
        left.warehouseName.localeCompare(right.warehouseName) ||
        left.productName.localeCompare(right.productName)
    );

import type { OrderItem, PurchaseOrder } from '@/module/purchases/domain/purchaseDocuments';
import { orderActions } from '@/module/purchases/domain/purchaseActions';
import type { GoodsReceiptInput } from '@/module/purchases/domain/purchaseInputs';
import { remainingQty } from '@/module/purchases/domain/purchaseTotals';

export interface ReceiptLine {
  itemId: string;
  kind: 'GOODS' | 'SERVICE';
  name: string;
  schedule: Pick<OrderItem['schedule'], 'kind' | 'seq' | 'of'>;
  unitName: string | null;
  ordered: number;
  received: number;
  remaining: number;
  /** Stocked goods need a warehouse to land in. */
  stocked: boolean;
}

export const RECEIPT_MAX_FILES = 5;

export interface ReceiptFormValues {
  date: string;
  warehouseId: string;
  deliveryNote: string;
  memo: string;
  /** Quantity received now, per order line id; 0 skips the line. */
  quantities: Record<string, number>;
  /** Goods turned away at delivery, per order line id. */
  rejected: Record<string, number>;
  rejectionReasons: Record<string, string>;
  /** The signed BAPP; a service receipt cannot be recorded without it. */
  files: File[];
}

export type ReceiptDateError = 'required' | 'beforeOrder' | null;

export interface ReceiptErrors {
  date: ReceiptDateError;
  noQuantity: boolean;
  warehouse: boolean;
  /** A BAPP carries its own number (the service refuses a blank one). */
  deliveryNote: boolean;
  /** A BAPP needs the signed file. */
  files: boolean;
  /** Lines whose quantity is above what is still open. */
  overIds: string[];
  reasonIds: string[];
  memoTooLong: boolean;
}

const QTY_EPSILON = 1e-4;

export const itemName = (item: Pick<OrderItem, 'product' | 'description'>): string =>
  item.description || item.product?.name || '-';

/** The same status, advance-payment, receipt-mode, and remaining-quantity gate used by order actions. */
export const canReceive = (order: PurchaseOrder): boolean => orderActions(order).receive;

/** Lines that are only billed (an advance, shipping) are never received. */
export const receiptLines = (order: PurchaseOrder, kind?: 'GOODS' | 'SERVICE'): ReceiptLine[] =>
  order.items
    .filter(
      (item) =>
        !item.billOnly && (!kind || (item.kind ?? (order.isService ? 'SERVICE' : 'GOODS')) === kind)
    )
    .map((item) => ({
      itemId: item.id,
      kind: item.kind ?? (order.isService ? 'SERVICE' : 'GOODS'),
      name: itemName(item),
      schedule: { kind: item.schedule.kind, seq: item.schedule.seq, of: item.schedule.of },
      unitName: item.unitName,
      ordered: item.quantity,
      received: item.receivedQty,
      remaining: remainingQty(item.quantity, item.receivedQty + (item.pendingQty ?? 0)),
      stocked:
        (item.kind ?? (order.isService ? 'SERVICE' : 'GOODS')) === 'GOODS' &&
        Boolean(item.product?.isInventory),
    }));

/** The warehouse the receipt starts with: the order's own, or the only active one. */
export const defaultWarehouse = (order: PurchaseOrder, active: { id: string }[]): string =>
  order.warehouse?.id ?? (active.length === 1 ? active[0].id : '');

/** The service asks for a warehouse when stocked goods arrive and more than one is active. */
export const needsWarehouse = (
  order: PurchaseOrder,
  lines: ReceiptLine[],
  values: ReceiptFormValues,
  activeWarehouses: number
): boolean =>
  order.withReceipt &&
  activeWarehouses > 0 &&
  lines.some((line) => line.stocked && (values.quantities[line.itemId] ?? 0) > QTY_EPSILON);

/** Nothing is pre-filled: recording goods that did not arrive would post a journal. */
export const emptyReceiptForm = (
  order: PurchaseOrder,
  today: string,
  warehouseId = ''
): ReceiptFormValues => ({
  date: today,
  warehouseId,
  deliveryNote: '',
  memo: '',
  quantities: Object.fromEntries(receiptLines(order).map((line) => [line.itemId, 0])),
  rejected: {},
  rejectionReasons: {},
  files: [],
});

export const clampReceived = (value: number | string, remaining: number): number => {
  const parsed = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return 0;
  return Math.min(Math.round(parsed * 1e4) / 1e4, remaining);
};

/** Fills every line with what is still open ("receive everything that remains"). */
export const receiveAllRemaining = (values: ReceiptFormValues, lines: ReceiptLine[]) => ({
  ...values,
  quantities: Object.fromEntries(lines.map((line) => [line.itemId, line.remaining])),
});

export const validateReceipt = (
  values: ReceiptFormValues,
  order: PurchaseOrder,
  lines: ReceiptLine[],
  activeWarehouses = 0
): ReceiptErrors => {
  let date: ReceiptDateError = null;
  if (!values.date) date = 'required';
  else if (values.date < order.date) date = 'beforeOrder';
  const overIds = lines
    .filter((line) => (values.quantities[line.itemId] ?? 0) > line.remaining + QTY_EPSILON)
    .map((line) => line.itemId);
  const reasonIds = lines
    .filter(
      (line) =>
        (values.quantities[line.itemId] ?? 0) > QTY_EPSILON &&
        (values.rejected[line.itemId] ?? 0) > 0 &&
        !values.rejectionReasons[line.itemId]?.trim()
    )
    .map((line) => line.itemId);
  const noQuantity = !lines.some((line) => (values.quantities[line.itemId] ?? 0) > QTY_EPSILON);
  const warehouse =
    lines.some((line) => line.stocked && (values.quantities[line.itemId] ?? 0) > QTY_EPSILON) &&
    (!values.warehouseId || activeWarehouses === 0);
  const service = lines.some((line) => line.kind === 'SERVICE');
  const deliveryNote = !values.deliveryNote.trim();
  const files = service && values.files.length === 0;
  return {
    date,
    noQuantity,
    warehouse,
    deliveryNote,
    files,
    overIds,
    reasonIds,
    memoTooLong: receiptMemo(values, lines).length > 500,
  };
};

export const hasReceiptErrors = (errors: ReceiptErrors): boolean =>
  errors.date !== null ||
  errors.noQuantity ||
  errors.warehouse ||
  errors.deliveryNote ||
  errors.files ||
  errors.overIds.length > 0 ||
  errors.reasonIds.length > 0 ||
  errors.memoTooLong;

export const receiptMemo = (values: ReceiptFormValues, lines: ReceiptLine[]): string => {
  const reasons = lines
    .filter(
      (line) =>
        (values.quantities[line.itemId] ?? 0) > QTY_EPSILON &&
        (values.rejected[line.itemId] ?? 0) > 0
    )
    .map(
      (line) =>
        `${line.name} (${values.rejected[line.itemId]}${line.unitName ? ` ${line.unitName}` : ''}): ${values.rejectionReasons[line.itemId]?.trim() ?? ''}`
    );
  return [values.memo.trim(), ...reasons].filter(Boolean).join('\n');
};

export const toReceiptInput = (
  values: ReceiptFormValues,
  orderId: string,
  lines?: ReceiptLine[]
): GoodsReceiptInput => ({
  purchaseOrder: orderId,
  transactionDate: values.date,
  ...((!lines || lines.some((line) => line.kind === 'GOODS')) && values.warehouseId
    ? { warehouse: values.warehouseId }
    : {}),
  deliveryNote: values.deliveryNote.trim(),
  ...(receiptMemo(values, lines ?? []) ? { memo: receiptMemo(values, lines ?? []) } : {}),
  ...((!lines || lines.some((line) => line.kind === 'SERVICE')) && values.files.length > 0
    ? { attachments: values.files }
    : {}),
  items: Object.entries(values.quantities)
    .filter(
      ([id, quantity]) =>
        quantity > QTY_EPSILON && (!lines || lines.some((line) => line.itemId === id))
    )
    .map(([purchaseOrderItem, receivedQty]) => {
      const rejectedQty = values.rejected[purchaseOrderItem] ?? 0;
      return {
        purchaseOrderItem,
        receivedQty,
        ...(rejectedQty > QTY_EPSILON ? { rejectedQty } : {}),
      };
    }),
});

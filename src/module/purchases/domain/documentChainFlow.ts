import { routes } from '@/router/routes';
import type {
  ChainDocument,
  ChainDocumentCollection,
  ChainFlowStage,
  ChainType,
  DocumentChain,
} from './documentChain';

export const FLOW_COLLECTION_ORDER: Record<string, ChainDocumentCollection[]> = {
  request: ['purchaseRequests'],
  procurement: ['purchaseRequests'],
  order: ['purchaseOrders'],
  advance: ['purchaseBills', 'paymentRequests', 'purchasePayments'],
  receipt: ['goodsReceipts', 'purchaseBills', 'paymentRequests', 'purchasePayments'],
  bill: ['purchaseBills', 'paymentRequests', 'purchasePayments'],
  retention: ['purchaseBills', 'paymentRequests', 'purchasePayments'],
  return: ['purchaseReturns'],
};

export const ALL_COLLECTIONS: ChainDocumentCollection[] = [
  'purchaseRequests',
  'purchaseOrders',
  'goodsReceipts',
  'purchaseBills',
  'paymentRequests',
  'purchasePayments',
  'purchaseReturns',
];

export const COLLECTION_TYPE: Record<ChainDocumentCollection, ChainType> = {
  purchaseRequests: 'purchaseRequest',
  purchaseOrders: 'purchaseOrder',
  goodsReceipts: 'goodsReceipt',
  purchaseBills: 'purchaseBill',
  paymentRequests: 'paymentRequest',
  purchasePayments: 'purchasePayment',
  purchaseReturns: 'purchaseReturn',
};

export const COLLECTION_ROUTE: Record<ChainDocumentCollection, string> = {
  purchaseRequests: routes.purchases.requestDetail,
  purchaseOrders: routes.purchases.orderDetail,
  goodsReceipts: routes.purchases.receiptDetail,
  purchaseBills: routes.purchases.billDetail,
  paymentRequests: routes.purchases.paymentRequestDetail,
  purchasePayments: routes.purchases.paymentDetail,
  purchaseReturns: routes.purchases.returnDetail,
};

const COLLECTIONS: ChainDocumentCollection[] = [
  'purchaseRequests',
  'purchaseOrders',
  'goodsReceipts',
  'purchaseBills',
  'paymentRequests',
  'purchasePayments',
  'purchaseReturns',
];

const mergeDocuments = (first: ChainDocument[] = [], second: ChainDocument[] = []) => [
  ...new Map([...first, ...second].map((document) => [document.id, document])).values(),
];

const mergeAdjacentBillStages = (stages: ChainFlowStage[]): ChainFlowStage[] =>
  stages.reduce<ChainFlowStage[]>((result, stage) => {
    const previous = result.at(-1);
    const sameOrder =
      !previous?.purchaseOrderId ||
      !stage.purchaseOrderId ||
      previous.purchaseOrderId === stage.purchaseOrderId;
    const sameBillStage =
      previous?.type === 'bill' &&
      stage.type === 'bill' &&
      previous.label.trim() === stage.label.trim() &&
      Boolean(previous.purchaseBills?.length && stage.purchaseBills?.length && sameOrder);

    if (!previous || !sameBillStage) {
      result.push(stage);
      return result;
    }

    result[result.length - 1] = {
      ...previous,
      ...Object.fromEntries(
        COLLECTIONS.map((collection) => [
          collection,
          mergeDocuments(previous[collection], stage[collection]),
        ])
      ),
      completed: previous.completed ?? stage.completed,
      note: previous.note ?? stage.note,
      status: stage.status ?? previous.status,
      statusLabel: stage.statusLabel ?? previous.statusLabel,
    };
    return result;
  }, []);

const ensureReceiptStage = (
  stages: ChainFlowStage[],
  chain: DocumentChain,
  orderId?: string
): ChainFlowStage[] => {
  if (stages.some((stage) => stage.type === 'receipt')) return stages;

  const orderIndex = stages.findIndex(
    (stage) =>
      stage.type === 'order' &&
      (!orderId || !stage.purchaseOrderId || stage.purchaseOrderId === orderId)
  );
  if (orderIndex < 0) return stages;

  let insertAfter = orderIndex;
  for (
    let index = orderIndex + 1;
    index < stages.length && stages[index].type === 'advance';
    index += 1
  ) {
    insertAfter = index;
  }

  const receipt: ChainFlowStage = {
    type: 'receipt',
    label: '',
    purchaseOrderId: orderId,
    goodsReceipts: chain.goodsReceipts,
  };
  return [...stages.slice(0, insertAfter + 1), receipt, ...stages.slice(insertAfter + 1)];
};

/** Fix missing PO receipt stages and group consecutive invoices without losing their documents. */
export const normalizeFlowStages = (
  stages: ChainFlowStage[],
  chain: DocumentChain,
  options: { withReceipt?: boolean; orderId?: string } = {}
): ChainFlowStage[] => {
  const merged = mergeAdjacentBillStages(stages);
  return options.withReceipt ? ensureReceiptStage(merged, chain, options.orderId) : merged;
};

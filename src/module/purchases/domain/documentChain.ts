import { routes } from '@/router/routes';
import type { PurchaseStatus } from '@/module/purchases/domain/purchaseStatus';

/** What the chain endpoint calls the document the chain was asked from. */
export type ChainType =
  | 'purchaseRequest'
  | 'purchaseOrder'
  | 'goodsReceipt'
  | 'purchaseBill'
  | 'paymentRequest'
  | 'purchasePayment'
  | 'purchaseReturn';

export interface ChainDocument {
  id: string;
  number: string;
  status: string;
  statusLabel?: string;
  /** On a Payment Request: `DP` (advance) or `SETTLEMENT`. */
  kind?: string;
  /** On a purchase request: the selected route and approval state of procurement. */
  procurement?: { route?: string; routeLabel: string; status?: string; statusLabel: string };
  reorderSource?: { id: string; number: string };
  reorderApproval?: { statusLabel?: string; stage?: number };
}

export type ChainDocumentCollection =
  | 'purchaseRequests'
  | 'purchaseOrders'
  | 'goodsReceipts'
  | 'purchaseBills'
  | 'paymentRequests'
  | 'purchasePayments'
  | 'purchaseReturns';

/** One ordered event from the chain endpoint, with only the documents related to that event. */
export type ChainFlowStage = {
  type: string;
  label: string;
  purchaseOrderId?: string;
  note?: string;
  completed?: boolean;
  status?: string;
  statusLabel?: string;
} & Partial<Record<ChainDocumentCollection, ChainDocument[]>>;

/** Every document linked to the one asked about, grouped by kind, oldest step first. */
export interface DocumentChain {
  purchaseRequests: ChainDocument[];
  purchaseOrders: ChainDocument[];
  goodsReceipts: ChainDocument[];
  purchaseBills: ChainDocument[];
  paymentRequests: ChainDocument[];
  purchasePayments: ChainDocument[];
  purchaseReturns: ChainDocument[];
  /** Ordered timeline from the service; legacy flat arrays remain for older consumers. */
  flow?: ChainFlowStage[];
}

export type JourneyKind =
  | 'request'
  | 'procurement'
  | 'order'
  | 'advance'
  | 'receipt'
  | 'bill'
  | 'settlement'
  | 'voucher'
  | 'return'
  | 'retention'
  | 'complete'
  | (string & {});

/** done: happened; next: what comes now; todo: still ahead; skipped: this purchase did not need it. */
export type JourneyState = 'done' | 'next' | 'todo' | 'skipped';

export interface JourneyStepData {
  kind: JourneyKind;
  state: JourneyState;
  documents: JourneyDocumentData[];
  /** Present only when this step came from the ordered `data.flow` response. */
  documentGroups?: JourneyDocumentGroup[];
  /** The document on screen belongs to this step. */
  current: boolean;
  /** A short state shown under a step that has no documents of its own, such as "Bidding · Draf". */
  note?: string;
  label?: string;
  stageLabel?: string;
}

export interface JourneyDocumentData {
  id: string;
  number: string;
  status: PurchaseStatus;
  statusLabel?: string;
  statusContext?: 'paymentRequest';
  to: string;
  current: boolean;
}

export interface JourneyDocumentGroup {
  collection: ChainDocumentCollection;
  documents: JourneyDocumentData[];
}

const DEAD = new Set(['VOID', 'CANCELLED', 'REJECTED', 'RETURNED']);
const APPROVED_REQUEST_STATUSES = new Set(['VERIFIED', 'IN_PROCUREMENT', 'COMPLETED']);
const ISSUED_ORDER_STATUSES = new Set([
  'SENT',
  'WAITING_ADVANCE',
  'WAITING_RECEIPT',
  'WAITING_BILL',
  'PARTIAL_RECEIVED',
  'RECEIVED',
  'COMPLETED',
  'CLOSED',
]);

/** A document that no longer counts in the purchase: cancelled, voided, rejected or sent back. */
export const isClosedStatus = (status: string): boolean => DEAD.has(status);
const live = (docs: ChainDocument[]) => docs.filter((doc) => !DEAD.has(doc.status));
export const isApprovedRequestStatus = (status: string): boolean =>
  APPROVED_REQUEST_STATUSES.has(status);
export const isIssuedOrderStatus = (status: string): boolean => ISSUED_ORDER_STATUSES.has(status);
const isIssuedOrder = (step: JourneyStepData): boolean =>
  step.kind === 'order' && step.documents.some((doc) => isIssuedOrderStatus(doc.status));

const toDocs = (
  docs: ChainDocument[],
  route: string,
  currentId?: string,
  statusContext?: 'paymentRequest'
) =>
  docs.map((doc) => ({
    id: doc.id,
    number: doc.number,
    status: doc.status as PurchaseStatus,
    statusLabel: doc.statusLabel,
    statusContext,
    to: route.replace(':id', doc.id),
    current: doc.id === currentId,
  }));

const FLOW_COLLECTION_ORDER: Record<string, ChainDocumentCollection[]> = {
  request: ['purchaseRequests'],
  procurement: ['purchaseRequests'],
  order: ['purchaseOrders'],
  advance: ['purchaseBills', 'paymentRequests', 'purchasePayments'],
  receipt: ['goodsReceipts', 'purchaseBills', 'paymentRequests', 'purchasePayments'],
  bill: ['purchaseBills', 'paymentRequests', 'purchasePayments'],
  retention: ['purchaseBills', 'paymentRequests', 'purchasePayments'],
  return: ['purchaseReturns'],
};

const ALL_COLLECTIONS: ChainDocumentCollection[] = [
  'purchaseRequests',
  'purchaseOrders',
  'goodsReceipts',
  'purchaseBills',
  'paymentRequests',
  'purchasePayments',
  'purchaseReturns',
];

const COLLECTION_TYPE: Record<ChainDocumentCollection, ChainType> = {
  purchaseRequests: 'purchaseRequest',
  purchaseOrders: 'purchaseOrder',
  goodsReceipts: 'goodsReceipt',
  purchaseBills: 'purchaseBill',
  paymentRequests: 'paymentRequest',
  purchasePayments: 'purchasePayment',
  purchaseReturns: 'purchaseReturn',
};

const COLLECTION_ROUTE: Record<ChainDocumentCollection, string> = {
  purchaseRequests: routes.purchases.requestDetail,
  purchaseOrders: routes.purchases.orderDetail,
  goodsReceipts: routes.purchases.receiptDetail,
  purchaseBills: routes.purchases.billDetail,
  paymentRequests: routes.purchases.paymentRequestDetail,
  purchasePayments: routes.purchases.paymentDetail,
  purchaseReturns: routes.purchases.returnDetail,
};

/** Preserve the service's event order and its per-event document associations. */
export const flowSteps = (
  chain: DocumentChain,
  current?: { type: ChainType; id: string }
): JourneyStepData[] => {
  let currentDocumentShown = false;
  const stages = chain.flow ?? [];
  const orderStages = stages.filter((stage) => stage.type === 'order');
  const linkedOrders = [
    ...chain.purchaseOrders,
    ...orderStages.flatMap((stage) => stage.purchaseOrders ?? []),
  ];
  // Procurement approval creates the PO/SPK, so a linked live order proves this stage is complete.
  const hasLinkedOrder =
    live(linkedOrders).length > 0 ||
    orderStages.some(
      (stage) =>
        Boolean(stage.purchaseOrderId) &&
        !linkedOrders.some((order) => order.id === stage.purchaseOrderId && DEAD.has(order.status))
    );
  const inactiveOrderStatuses = new Set(['CLOSED', 'CANCELLED', 'CANCELED', 'VOID', 'REJECTED']);
  const eligibleStages = stages.filter((stage) => {
    if (stage.type !== 'completion' || !stage.purchaseOrderId) return true;
    const order = linkedOrders.find((candidate) => candidate.id === stage.purchaseOrderId);
    return !order || !inactiveOrderStatuses.has(order.status);
  });
  const steps = eligibleStages.map((stage): JourneyStepData => {
    const preferred = FLOW_COLLECTION_ORDER[stage.type] ?? ALL_COLLECTIONS;
    const collectionOrder = [
      ...preferred,
      ...ALL_COLLECTIONS.filter((collection) => !preferred.includes(collection)),
    ];
    const documentGroups = collectionOrder.flatMap((collection) => {
      const docs =
        collection === 'purchaseOrders' && stage.type === 'order' && !stage[collection]?.length
          ? stage.purchaseOrderId
            ? chain.purchaseOrders.filter((doc) => doc.id === stage.purchaseOrderId)
            : []
          : (stage[collection] ?? []);
      const emptyAdvancePaymentGroup =
        stage.type === 'advance' &&
        (collection === 'paymentRequests' || collection === 'purchasePayments');
      if (docs.length === 0 && !emptyAdvancePaymentGroup) return [];
      const currentType = COLLECTION_TYPE[collection];
      const currentId =
        current?.type === currentType && !currentDocumentShown ? current.id : undefined;
      const documents = toDocs(
        docs,
        COLLECTION_ROUTE[collection],
        currentId,
        collection === 'paymentRequests' ? 'paymentRequest' : undefined
      );
      currentDocumentShown ||= documents.some((doc) => doc.current);
      return [
        {
          collection,
          documents,
        },
      ];
    });
    const documents = documentGroups.flatMap((group) => group.documents);
    const currentStage =
      documents.some((doc) => doc.current) ||
      (current?.type === 'purchaseOrder' &&
        stage.type === 'order' &&
        stage.purchaseOrderId === current.id);
    const stageRequests = stage.purchaseRequests?.length
      ? stage.purchaseRequests
      : chain.purchaseRequests;
    const procurementRequests = live(stageRequests);
    const procurement = procurementRequests.find((request) => request.procurement)?.procurement;
    const requestDocuments = procurementRequests;
    const requestApproved =
      stage.type === 'request' &&
      requestDocuments.length > 0 &&
      requestDocuments.every((request) => isApprovedRequestStatus(request.status));
    const hasCompletedRequest = procurementRequests.some(
      (request) => request.status === 'COMPLETED'
    );
    const procurementCompleted =
      procurement?.status === 'APPROVED' || hasCompletedRequest || hasLinkedOrder;
    const procurementNotCreated =
      stage.type === 'procurement' && !procurement && !procurementCompleted;
    const procurementNote = procurement
      ? [procurement.routeLabel, procurement.statusLabel].filter(Boolean).join(' · ')
      : undefined;
    const receiptDocuments = live(stage.goodsReceipts ?? []);
    const receiptCompleted =
      stage.type === 'receipt' &&
      receiptDocuments.length > 0 &&
      receiptDocuments.every((receipt) => receipt.status === 'POSTED');
    const orderIssued =
      stage.type === 'order' && documents.some((document) => isIssuedOrderStatus(document.status));
    const completionCompleted = stage.type === 'completion' && stage.completed === true;
    return {
      kind: stage.type,
      stageLabel: stage.label,
      state:
        completionCompleted || receiptCompleted || orderIssued
          ? 'done'
          : procurementNotCreated
            ? 'skipped'
            : requestApproved || (stage.type === 'procurement' && procurementCompleted)
              ? 'done'
              : 'todo',
      documents,
      documentGroups,
      current: currentStage,
      note:
        stage.type === 'procurement'
          ? (procurementNote ?? (procurementCompleted ? undefined : stage.note))
          : stage.type === 'completion'
            ? completionCompleted
              ? undefined
              : (stage.statusLabel ?? stage.note)
            : stage.note,
    };
  });
  const currentIndex = steps.findIndex((step) => step.current);
  const selectedOrderWasIssued = currentIndex >= 0 && isIssuedOrder(steps[currentIndex]);
  const activeIndex = selectedOrderWasIssued ? currentIndex + 1 : currentIndex;
  return steps.map((step, index) => ({
    ...step,
    state:
      step.state === 'skipped' || step.state === 'done'
        ? step.state
        : activeIndex < 0 || index > activeIndex
          ? 'todo'
          : index === activeIndex
            ? 'next'
            : 'done',
  }));
};

/**
 * The chain as the steps of the journey card, as in the reference web: request, procurement, order,
 * an advance when one was asked for, receipt, bill, settlement, voucher and, once one exists, the
 * return. A purchase without a request skips the first two; the first step still open is `next`.
 */
export const chainSteps = (
  chain: DocumentChain,
  current?: { type: ChainType; id: string }
): JourneyStepData[] => {
  if (chain.flow !== undefined) return flowSteps(chain, current);

  const advances = chain.paymentRequests.filter((doc) => doc.kind === 'DP');
  const settlements = chain.paymentRequests.filter((doc) => doc.kind !== 'DP');
  const hasOrders = live(chain.purchaseOrders).length > 0;
  const hasRequest = live(chain.purchaseRequests).length > 0;
  const withProcurement = live(chain.purchaseRequests).find((doc) => doc.procurement);
  const procurementNote = withProcurement?.procurement
    ? `${withProcurement.procurement.routeLabel} · ${withProcurement.procurement.statusLabel}`
    : '';
  const currentOrder = chain.purchaseOrders.find((doc) => doc.id === current?.id);
  const reorderOrder = currentOrder?.reorderSource
    ? currentOrder
    : chain.purchaseOrders.find((doc) => doc.reorderSource);
  const ofType = (...types: ChainType[]) => Boolean(current && types.includes(current.type));
  const cid = (type: ChainType) => (current?.type === type ? current.id : undefined);
  const steps: JourneyStepData[] = [
    {
      kind: 'request',
      state: hasRequest ? 'done' : hasOrders ? 'skipped' : 'todo',
      documents: toDocs(
        chain.purchaseRequests,
        routes.purchases.requestDetail,
        cid('purchaseRequest')
      ),
      current: ofType('purchaseRequest'),
    },
    {
      kind: 'procurement',
      state: !hasRequest && hasOrders ? 'skipped' : hasOrders ? 'done' : 'todo',
      documents: [],
      current: false,
      ...(reorderOrder
        ? { label: 'reorder', note: reorderOrder.reorderApproval?.statusLabel ?? '' }
        : procurementNote
          ? { note: procurementNote }
          : {}),
    },
    {
      kind: 'order',
      state: hasOrders ? 'done' : 'todo',
      documents: toDocs(chain.purchaseOrders, routes.purchases.orderDetail, cid('purchaseOrder')),
      current: ofType('purchaseOrder'),
    },
    ...(advances.length > 0
      ? [
          {
            kind: 'advance' as const,
            state: live(advances).length > 0 ? ('done' as const) : ('todo' as const),
            documents: toDocs(
              advances,
              routes.purchases.paymentRequestDetail,
              cid('paymentRequest'),
              'paymentRequest'
            ),
            current: ofType('paymentRequest') && advances.some((doc) => doc.id === current?.id),
          },
        ]
      : []),
    {
      kind: 'receipt',
      state: live(chain.goodsReceipts).length > 0 ? 'done' : 'todo',
      documents: toDocs(chain.goodsReceipts, routes.purchases.receiptDetail, cid('goodsReceipt')),
      current: ofType('goodsReceipt'),
    },
    {
      kind: 'bill',
      state: live(chain.purchaseBills).length > 0 ? 'done' : 'todo',
      documents: toDocs(chain.purchaseBills, routes.purchases.billDetail, cid('purchaseBill')),
      current: ofType('purchaseBill'),
    },
    {
      kind: 'settlement',
      state: live(settlements).length > 0 ? 'done' : 'todo',
      documents: toDocs(
        settlements,
        routes.purchases.paymentRequestDetail,
        cid('paymentRequest'),
        'paymentRequest'
      ),
      current: ofType('paymentRequest') && settlements.some((doc) => doc.id === current?.id),
    },
    {
      kind: 'voucher',
      state: live(chain.purchasePayments).length > 0 ? 'done' : 'todo',
      documents: toDocs(
        chain.purchasePayments,
        routes.purchases.paymentDetail,
        cid('purchasePayment')
      ),
      current: ofType('purchasePayment'),
    },
    ...(chain.purchaseReturns.length > 0
      ? [
          {
            kind: 'return' as const,
            state: live(chain.purchaseReturns).length > 0 ? ('done' as const) : ('todo' as const),
            documents: toDocs(
              chain.purchaseReturns,
              routes.purchases.returnDetail,
              cid('purchaseReturn')
            ),
            current: ofType('purchaseReturn'),
          },
        ]
      : []),
  ];
  const next = steps.findIndex((step) => step.state === 'todo');
  return steps.map((step, index) => (index === next ? { ...step, state: 'next' as const } : step));
};

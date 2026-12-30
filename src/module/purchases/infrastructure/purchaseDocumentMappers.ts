import { toOrderRetention } from '@/module/purchases/infrastructure/orderRetentionMapper';
import { toAdvanceState } from '@/module/purchases/infrastructure/advanceStateMappers';
import { toDocumentJournals } from '@/module/purchases/infrastructure/documentJournalMappers';
import { toReorderOrderFields } from '@/module/purchases/infrastructure/purchaseReorderMappers';
import { toOrderSent } from '@/module/purchases/infrastructure/orderSentMapper';
import { toOrderItem } from '@/module/purchases/infrastructure/purchaseOrderItemMapper';
import { toActivityEntry } from '@/module/purchases/infrastructure/activityLogMappers';
import type {
  BillItem,
  CreditApplication,
  DocumentAmounts,
  DocumentRef,
  GoodsReceipt,
  GoodsReceiptDisplayStatus,
  PayablesAging,
  PaymentVoucher,
  PurchaseBill,
  PurchaseOrder,
  PurchaseReturn,
  VendorCredits,
} from '@/module/purchases/domain/purchaseDocuments';
import type {
  AmountsDto,
  CreditApplicationDto,
  DocumentDto,
  DocumentRefDto,
  GoodsReceiptDto,
  PayablesAgingDto,
  PaymentVoucherDto,
  PurchaseBillDto,
  PurchaseOrderDto,
  PurchaseReturnDto,
  VendorCreditsDto,
} from '@/module/purchases/infrastructure/purchaseDto';
import { toPriceChangeRequest } from '@/module/purchases/infrastructure/purchasePriceChangeMappers';
import {
  refId,
  toApproval,
  toAttachments,
  toDate,
  toDateOrNull,
  toParty,
  toPaymentMethod,
  toProduct,
  toPurchaseTaxDetails,
  toTax,
} from '@/module/purchases/infrastructure/purchaseMappers';

const base = (dto: DocumentDto) => ({
  id: dto.id,
  number: dto.transactionNumber,
  date: toDate(dto.transactionDate),
  memo: dto.memo ?? '',
  createdById: dto.createdBy,
  createdAt: dto.createdAt,
  attachments: toAttachments(dto.attachments),
});

const toAmounts = (dto: AmountsDto): DocumentAmounts => ({
  subtotal: dto.subtotal,
  discountType: dto.discountType ?? null,
  discountValue: dto.discountValue ?? 0,
  discountAmount: dto.discountAmount,
  taxAmount: dto.taxAmount,
  taxDetails: toPurchaseTaxDetails(dto.taxDetails),
  total: dto.total,
  withholdingType: dto.withholdingType ?? null,
  withholdingValue: dto.withholdingValue ?? 0,
  withholdingAmount: dto.withholdingAmount,
  withholdingTaxCode: dto.withholdingTaxCode ?? null,
  finalAmount: dto.finalAmount,
  isPriceIncludeTax: Boolean(dto.isPriceIncludeTax),
});

export const toPurchaseOrder = (dto: PurchaseOrderDto): PurchaseOrder => ({
  ...base(dto),
  ...toAmounts(dto),
  statusLabel: dto.statusLabel ?? '',
  documentLabel: dto.documentLabel ?? 'PO',
  isService: Boolean(dto.isService),
  expectedDate: toDateOrNull(dto.expectedDate),
  vendor: toParty(dto.vendor),
  vendorEmails: dto.vendor.emails ?? [],
  purchaseRequestId: dto.purchaseRequestRef?.id ?? refId(dto.purchaseRequest),
  purchaseRequestNumber: dto.purchaseRequestRef?.transactionNumber ?? '',
  purchaseRequestPurpose: dto.purchaseRequestRef?.purpose ?? '',
  paymentTermName: dto.paymentTerm?.name ?? null,
  warranty: dto.warranty ?? '',
  warehouse: dto.warehouse ? { id: dto.warehouse.id, name: dto.warehouse.name } : null,
  deliveryAddress: dto.deliveryAddress ?? '',
  status: dto.status as PurchaseOrder['status'],
  withReceipt: dto.withReceipt !== false,
  items: dto.items.map(toOrderItem),
  commercialItems: (dto.commercialItems ?? []).map((item) => ({
    id: item.physicalItemId || item.billingItemId,
    description: item.description,
    quantity: item.quantity,
    unitName: typeof item.unit === 'string' ? item.unit : (item.unit?.name ?? null),
    unitPrice: item.unitPrice,
    amount: item.amount,
    receivedQty: item.receivedQty ?? 0,
    billedQty: item.billedQty ?? 0,
    physicalItemId: item.physicalItemId,
    billingItemId: item.billingItemId,
    billingQuantity: item.billingQuantity,
  })),
  advance: {
    amount: dto.advance?.amount ?? 0,
    requested: dto.advance?.requested ?? 0,
    paid: dto.advance?.paid ?? 0,
    used: dto.advance?.used ?? 0,
    available: dto.advance?.available ?? 0,
  },
  advanceState: toAdvanceState(dto.advanceState),
  advanceCancellationApproval: dto.advanceCancellationApproval
    ? {
        status: dto.advanceCancellationApproval.status ?? '',
        reason: dto.advanceCancellationApproval.reason ?? '',
        requestedAt: dto.advanceCancellationApproval.requestedAt ?? null,
        requestedBy: dto.advanceCancellationApproval.requestedBy?.name ?? null,
        approval: toApproval(dto.advanceCancellationApproval),
      }
    : null,
  effectivePaymentTermLabel: dto.effectivePaymentTermLabel ?? null,
  activityLog: (dto.activityLog ?? []).map(toActivityEntry),
  retention: toOrderRetention(dto.retention),
  payableAmount: dto.payableAmount ?? 0,
  billedAmount: dto.billedAmount ?? 0,
  paymentStages: dto.paymentStages ?? [],
  pendingPriceChange: toPriceChangeRequest(dto.pendingPriceChange),
  priceChangeHistory: (dto.priceChangeHistory ?? []).flatMap((entry) => {
    const request = toPriceChangeRequest(entry);
    return request ? [request] : [];
  }),
  sent: toOrderSent(dto),
  ...toReorderOrderFields(dto),
});

export const toGoodsReceipt = (dto: GoodsReceiptDto): GoodsReceipt => ({
  ...base(dto),
  journals: toDocumentJournals(dto.journals),
  kind: dto.kind ?? 'GOODS',
  documentLabel: dto.documentLabel ?? (dto.kind === 'SERVICE' ? 'BAPP' : 'FPB'),
  statusLabel: dto.displayStatus || dto.status !== 'POSTED' ? (dto.statusLabel ?? '') : '',
  vendor: toParty(dto.vendor),
  purchaseOrderId: dto.purchaseOrderRef?.id ?? refId(dto.purchaseOrder),
  purchaseOrderNumber: dto.purchaseOrderRef?.transactionNumber ?? '',
  warehouse: dto.warehouse ? { id: dto.warehouse.id, name: dto.warehouse.name } : null,
  deliveryNote: dto.deliveryNote ?? '',
  status: dto.status as GoodsReceipt['status'],
  displayStatus: (dto.displayStatus ??
    (dto.status === 'POSTED'
      ? dto.billRefs?.length
        ? 'BILLED'
        : 'UNBILLED'
      : dto.status)) as GoodsReceiptDisplayStatus,
  orderedQuantityLabel: dto.orderedQuantityLabel ?? undefined,
  receivedQuantityLabel: dto.receivedQuantityLabel ?? undefined,
  rejectedQuantityLabel: dto.rejectedQuantityLabel ?? undefined,
  items: dto.items.map((item) => ({
    id: item._id,
    purchaseOrderItemId: item.purchaseOrderItem,
    product: toProduct(item.product),
    description: item.description ?? '',
    receivedQty: item.receivedQty,
    rejectedQty: item.rejectedQty ?? 0,
    accrualAmount: item.accrualAmount,
    advanceAmount: item.advanceAmount ?? 0,
    freightAmount: item.freightAmount ?? 0,
    amount: item.amount ?? undefined,
    discountAmount: item.discountAmount ?? undefined,
  })),
  amount: dto.amount ?? 0,
  paymentStages: dto.paymentStages ?? [],
  journalId: dto.journalTransaction ?? null,
  billRefs: (dto.billRefs ?? []).map((ref) => ({
    id: ref.id,
    number: ref.transactionNumber ?? '',
    status: ref.status ?? '',
  })),
  approval: toApproval(dto),
});

const toBillItem = (dto: PurchaseBillDto['items'][number]): BillItem => ({
  id: dto._id,
  purchaseOrderItemId: dto.purchaseOrderItem ?? '',
  product: toProduct(dto.product),
  account: dto.account ? { id: dto.account.id, name: dto.account.name ?? '' } : null,
  description: dto.description ?? '',
  quantity: dto.quantity,
  unitName: dto.unit?.name ?? dto.product?.unit?.name ?? null,
  unitPrice: dto.unitPrice,
  tax: toTax(dto.tax),
  taxes: (dto.taxes ?? []).flatMap((tax) => {
    const mapped = toTax(tax);
    return mapped ? [mapped] : [];
  }),
  taxDetails: toPurchaseTaxDetails(dto.taxDetails),
  discountAmount: dto.discountAmount,
  taxAmount: dto.taxAmount,
  amount: dto.amount,
  returnedQty: dto.returnedQty ?? 0,
});

const toDocumentRef = (dto: DocumentRefDto): DocumentRef => ({
  id: dto.id,
  number: dto.transactionNumber ?? '',
  status: dto.status ?? '',
});

const toCreditApplication = (dto: CreditApplicationDto): CreditApplication => {
  const { source } = dto;
  const reference = source === 'ADVANCE' ? dto.advance : dto.purchaseReturn;
  return {
    id: dto._id ?? dto.id ?? '',
    source,
    sourceId: dto.sourceId ?? refId(reference),
    sourceNumber:
      typeof reference === 'object' && reference ? (reference.transactionNumber ?? '') : '',
    amount: dto.amount,
    date: toDate(dto.appliedAt),
    status: dto.voided ? 'VOID' : 'ACTIVE',
  };
};

export const toPurchaseBill = (dto: PurchaseBillDto): PurchaseBill => {
  const orderRefs = (dto.purchaseOrderRefs ?? []).map(toDocumentRef);
  return {
    ...base(dto),
    ...toAmounts(dto),
    journals: toDocumentJournals(dto.journals),
    paymentStages: dto.paymentStages ?? [],
    source: dto.source ?? 'RECEIPT',
    noMatch: Boolean(dto.noMatch),
    kind: dto.kind === 'RETENTION_RELEASE' ? 'RETENTION_RELEASE' : 'BILL',
    retentionAmount: dto.retentionAmount ?? 0,
    bastNumber: dto.retentionRelease?.bastNumber ?? '',
    bastDate: toDateOrNull(dto.retentionRelease?.releaseDate),
    statusLabel: dto.statusLabel ?? '',
    displayStatus: (dto.displayStatus ?? dto.status) as PurchaseBill['displayStatus'],
    displayStatusLabel: dto.displayStatusLabel ?? '',
    vendor: toParty(dto.vendor),
    purchaseOrderId: orderRefs[0]?.id ?? '',
    vendorInvoiceNumber: dto.vendorInvoiceNumber ?? '',
    taxInvoiceNumber: dto.taxInvoiceNumber ?? '',
    vendorInvoiceTotal: dto.vendorInvoiceTotal ?? null,
    dueDate: toDateOrNull(dto.dueDate),
    paymentTermName: dto.paymentTerm?.name ?? null,
    status: dto.status as PurchaseBill['status'],
    items: dto.items.map(toBillItem),
    tags: dto.tags ?? [],
    paidAmount: dto.paidAmount,
    returnedAmount: dto.returnedAmount,
    creditAppliedAmount: dto.creditAppliedAmount,
    remainingAmount: dto.remainingAmount,
    heldAmount: dto.heldAmount ?? 0,
    requestableAmount: dto.requestableAmount ?? 0,
    goodsReceiptRefs: (dto.goodsReceiptRefs ?? []).map(toDocumentRef),
    purchaseOrderRefs: orderRefs,
    paymentRequestRefs: (dto.paymentRequestRefs ?? []).map(toDocumentRef),
    returnRefs: (dto.returnRefs ?? []).map(toDocumentRef),
    variances: (dto.variances ?? []).map((variance) => ({
      type: variance.type,
      expected: variance.expected ?? 0,
      actual: variance.actual ?? 0,
    })),
    creditApplications: (dto.creditApplications ?? []).map(toCreditApplication),
    journalId: dto.journalTransaction ?? null,
    verifiedAt: dto.verifiedAt ?? null,
  };
};

export const toPaymentVoucher = (dto: PaymentVoucherDto): PaymentVoucher => ({
  ...base(dto),
  journals: toDocumentJournals(dto.journals),
  statusLabel: dto.statusLabel ?? '',
  vendor: toParty(dto.vendor),
  recipientBank: dto.recipientBank
    ? {
        bankName: dto.recipientBank.bankName ?? '',
        accountNumber: dto.recipientBank.accountNumber ?? '',
        accountHolder: dto.recipientBank.accountHolder ?? '',
      }
    : null,
  status: dto.status as PaymentVoucher['status'],
  approvalRequired: dto.approvalRequired === true,
  approval: toApproval(dto),
  items: (dto.itemRefs ?? []).map((line) => ({
    requestId: line.paymentRequest.id,
    requestNumber: line.paymentRequest.transactionNumber ?? '',
    kind: line.kind,
    amount: line.amount,
    billId: line.bill?.id ?? null,
    billNumber: line.bill?.transactionNumber ?? null,
    vendorInvoiceNumber: line.bill?.vendorInvoiceNumber ?? '',
    orderId: line.purchaseOrder?.id ?? null,
    orderNumber: line.purchaseOrder?.transactionNumber ?? null,
    saleReturnId: line.saleReturn?.id ?? null,
    saleReturnNumber: line.saleReturn?.transactionNumber ?? null,
    paymentStages: line.paymentStages ?? [],
  })),
  totalAmount: dto.totalAmount,
  paymentMethod: typeof dto.paymentMethod === 'object' ? toPaymentMethod(dto.paymentMethod) : null,
  depositAccountId: refId(dto.depositAccount) || null,
  depositAccountName:
    dto.depositAccount && typeof dto.depositAccount === 'object'
      ? (dto.depositAccount.name ?? null)
      : null,
  paymentSchedule: toDateOrNull(dto.paymentSchedule),
  adminFee: dto.adminFee ?? 0,
  referenceNumber: dto.referenceNumber ?? '',
  journalId: dto.journalTransaction ?? null,
  paidAt: dto.paidAt ?? null,
  voidReason: dto.voidReason ?? null,
});

export const toPurchaseReturn = (dto: PurchaseReturnDto): PurchaseReturn => ({
  ...base(dto),
  history: (dto.history ?? []).map((entry, index) => {
    const action = entry.action ?? entry.type ?? '';
    const at = entry.at ?? entry.date ?? '';
    return toActivityEntry({
      ...entry,
      id: entry.id ?? `return-${action || 'event'}-${at || index}`,
      action,
      actionLabel: entry.actionLabel ?? entry.label ?? action,
      at,
      note: entry.note ?? entry.reason ?? '',
    });
  }),
  journals: toDocumentJournals(dto.journals),
  statusLabel: dto.statusLabel ?? '',
  settlementLabel: dto.settlementLabel ?? '',
  settlement: (dto.settlement as PurchaseReturn['settlement']) ?? 'DEDUCT',
  warehouse: dto.warehouse ? { id: dto.warehouse.id, name: dto.warehouse.name } : null,
  billNumber: dto.billRef?.transactionNumber ?? '',
  vendor: toParty(dto.vendor),
  billId: refId(dto.bill),
  reason: dto.reason,
  status: dto.status as PurchaseReturn['status'],
  items: dto.items.map((item) => ({
    id: item._id,
    billItemId: item.billItem,
    product: toProduct(item.product),
    description: item.description ?? '',
    quantity: item.quantity,
    amount: item.amount,
    discountAmount: item.discountAmount,
    taxAmount: item.taxAmount,
    taxDetails: toPurchaseTaxDetails(item.taxDetails),
  })),
  amount: dto.amount,
  discountAmount: dto.discountAmount,
  net: dto.net,
  taxAmount: dto.taxAmount,
  taxDetails: toPurchaseTaxDetails(dto.taxDetails),
  withholdingAmount: dto.withholdingAmount,
  finalAmount: dto.finalAmount,
  appliedToBill: dto.appliedToBill ?? 0,
  creditUsed: dto.creditUsed ?? 0,
  creditRemaining: dto.creditRemaining ?? 0,
  refundAmount: dto.refundAmount ?? 0,
  journalId: dto.journalTransaction ?? null,
});

export const toVendorCredits = (dto: VendorCreditsDto): VendorCredits => ({
  lines: [
    ...dto.advances.map((line) => ({
      id: line.id,
      source: 'ADVANCE' as const,
      number: line.transactionNumber,
      date: toDate(line.transactionDate),
      amount: line.amount ?? line.available,
      available: line.available,
    })),
    ...dto.returns.map((line) => ({
      id: line.id,
      source: 'RETURN' as const,
      number: line.transactionNumber,
      date: toDate(line.transactionDate),
      amount: line.amount ?? line.available,
      available: line.available,
    })),
  ],
  total: dto.total,
});

export const toPayablesAging = (dto: PayablesAgingDto): PayablesAging => ({
  asOf: toDate(dto.asOf),
  rows: dto.rows.map((row) => {
    const vendor = typeof row.vendor === 'object' && row.vendor ? row.vendor : null;
    return {
      vendorId: row.vendorId ?? vendor?.id ?? (typeof row.vendor === 'string' ? row.vendor : ''),
      vendorName: row.vendorName ?? vendor?.displayName ?? '-',
      billCount: row.billCount,
      totalRemaining: row.totalRemaining,
      current: row.current,
      days1to30: row.days1to30,
      days31to60: row.days31to60,
      days61to90: row.days61to90,
      over90: row.over90,
    };
  }),
  totals: dto.totals,
});

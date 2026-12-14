import type {
  OrderRef,
  Procurement,
  ProcurementRejection,
  ProcurementRejectKind,
  ProcurementStatus,
  Quote,
  QuoteScores,
  QuoteTotals,
  RejectedWinner,
  TermSchedule,
  TermSnapshot,
} from '@/module/purchases/domain/procurement';
import type { MaintenanceUnit, NamedRef, UserInfo } from '@/module/purchases/domain/purchaseCommon';
import type {
  PurchaseRequest,
  PurchaseRequestStatus,
  RequestItem,
} from '@/module/purchases/domain/purchaseRequest';
import type { DocumentDto } from '@/module/purchases/infrastructure/purchaseDto';
import {
  toApproval,
  toAttachments,
  toDate,
  toDateOrNull,
  toParty,
  toProduct,
  toPurchaseTaxDetails,
} from '@/module/purchases/infrastructure/purchaseMappers';
import type {
  OrderRefDto,
  PurchaseRequestDto,
  ProcurementRejectionDto,
  QuoteDto,
  RejectedWinnerDto,
  RequestItemDto,
  TermSnapshotDto,
  UserInfoDto,
} from '@/module/purchases/infrastructure/requestDto';

const toUser = (dto: UserInfoDto | null | undefined): UserInfo | null =>
  dto ? { id: dto.id, name: dto.name ?? '', email: dto.email ?? '', title: dto.title ?? '' } : null;

const toRequestItem = (dto: RequestItemDto): RequestItem => {
  const unit: NamedRef | null = dto.unit
    ? { id: dto.unit.id, name: dto.unit.name ?? '' }
    : dto.product?.unit
      ? { id: dto.product.unit.id ?? '', name: dto.product.unit.name ?? '' }
      : null;
  return {
    id: dto._id,
    kind: dto.kind,
    product: toProduct(dto.product),
    description: dto.description ?? '',
    specification: dto.specification ?? '',
    quantity: dto.quantity,
    unit,
  };
};

const toTerm = (dto: TermSnapshotDto | null | undefined): TermSnapshot | null =>
  dto
    ? {
        paymentTermId: dto.paymentTerm ?? '',
        name: dto.name ?? '',
        advanceType: dto.advanceType ?? 'none',
        billingSplit: dto.billingSplit ?? 'single',
        hasDueTerm: Boolean(dto.hasDueTerm),
        hasRetention: Boolean(dto.hasRetention),
        advancePercent: dto.advancePercent ?? 0,
        installments: dto.installments ?? null,
        installmentPercents: dto.installmentPercents ?? [],
        dueDays: dto.dueDays ?? null,
        periods: dto.periods ?? null,
        periodUnit: dto.billingSplit === 'recurring' ? (dto.periodUnit ?? 'monthly') : null,
        retentionPercent: dto.retentionPercent ?? 0,
        maintenanceDuration: dto.maintenanceDuration ?? dto.maintenanceMonths ?? 0,
        maintenanceUnit: (dto.maintenanceUnit ?? 'month') as MaintenanceUnit,
      }
    : null;

const score = (value: number | null | undefined): number | null => value ?? null;

const toScores = (dto: QuoteDto['scores']): QuoteScores => ({
  price: score(dto?.price),
  spec: score(dto?.spec),
  delivery: score(dto?.delivery),
  term: score(dto?.term),
});

/**
 * The service keeps the discount as a mode and a value, and still sends the rupiah amount. A quote
 * from before the mode existed has only the amount, which is then a rupiah discount.
 */
const toDiscount = (dto: QuoteDto): Pick<Quote, 'discountType' | 'discountValue'> =>
  dto.discountType === 'percentage'
    ? { discountType: 'percentage', discountValue: dto.discountValue ?? 0 }
    : { discountType: 'nominal', discountValue: dto.discountValue || (dto.discountAmount ?? 0) };

const toQuote = (dto: QuoteDto): Quote => ({
  id: dto._id,
  vendor: toParty(dto.vendor),
  number: dto.quotationNumber ?? '',
  validUntil: toDateOrNull(dto.validUntil),
  description: dto.description ?? '',
  attachments: toAttachments(dto.attachments),
  paymentTermId: dto.paymentTerm ?? '',
  term: toTerm(dto.termSnapshot),
  leadDays: dto.leadDays ?? null,
  warranty: dto.warranty ?? '',
  withReceipt: dto.withReceipt !== false,
  isPriceIncludeTax: Boolean(dto.isPriceIncludeTax),
  ...toDiscount(dto),
  discountAmount: dto.discountAmount ?? 0,
  shippingAmount: dto.shippingAmount ?? 0,
  lines: (dto.lines ?? []).map((line) => ({
    requestItemId: line.requestItem,
    unitPrice: line.unitPrice,
    finalPrice: line.finalPrice ?? null,
    specification: line.specification ?? '',
    taxId: line.tax?.id ?? '',
    taxName: line.tax?.name ?? '',
    taxIds:
      line.taxes?.map((tax) => (typeof tax === 'string' ? tax : tax.id)) ??
      (line.tax?.id ? [line.tax.id] : []),
    taxNames:
      line.taxes?.flatMap((tax) => (typeof tax === 'string' || !tax.name ? [] : [tax.name])) ??
      (line.tax?.name ? [line.tax.name] : []),
  })),
  scores: toScores(dto.scores),
});

type ScheduleDto = NonNullable<
  NonNullable<NonNullable<PurchaseRequestDto['procurementView']>['quotes']>[number]['termSchedule']
>;

const toSchedule = (dto: ScheduleDto | null | undefined): TermSchedule | null =>
  dto
    ? {
        rows: (dto.rows ?? []).map((row) => ({
          kind: row.kind,
          seq: row.seq ?? 1,
          of: row.of ?? 1,
          label: row.label ?? '',
          percent: row.percent ?? 0,
          amount: row.amount ?? 0,
          retentionAmount: row.retentionAmount ?? 0,
          withheld: row.withheld === true,
        })),
        percent: dto.percent ?? 0,
        amount: dto.amount ?? 0,
        advanceAmount: dto.advanceAmount ?? 0,
        advancePercent: dto.advancePercent ?? 0,
        afterAdvanceAmount: dto.afterAdvanceAmount ?? 0,
        afterAdvancePercent: dto.afterAdvancePercent ?? 0,
        retentionAmount: dto.retentionAmount ?? 0,
      }
    : null;

/** Newest first, so the latest reason for a vendor is the one found first. */
const toRejectedWinners = (list: RejectedWinnerDto[] | null | undefined): RejectedWinner[] =>
  (list ?? [])
    .map((entry) => ({
      vendorId: entry.vendor,
      reason: entry.reason ?? '',
      rejectedAt: entry.rejectedAt ?? null,
      rejectedByName: entry.rejectedByInfo?.name ?? '',
      amount: entry.amount ?? null,
    }))
    .sort((a, b) => (b.rejectedAt ?? '').localeCompare(a.rejectedAt ?? ''));

const toRejectKind = (
  kind: ProcurementRejectionDto['rejectKind'] | ProcurementRejectKind | null | undefined
): ProcurementRejectKind | null => (kind === 'VENDOR' || kind === 'REVISION' ? kind : null);

/** History is oldest first so the resubmission number and latest decision are stable. */
const toProcurementRejections = (
  list: ProcurementRejectionDto[] | null | undefined
): ProcurementRejection[] =>
  (list ?? [])
    .flatMap((entry) => {
      const kind = toRejectKind(entry.rejectKind);
      if (!kind) return [];
      const winningVendor = entry.winner;
      const winningVendorId =
        typeof winningVendor === 'string' ? winningVendor : (winningVendor?.id ?? null);
      return [
        {
          kind,
          reason: entry.reason ?? '',
          rejectedAt: toDateOrNull(entry.rejectedAt),
          rejectedByName:
            typeof entry.rejectedBy === 'object' && entry.rejectedBy !== null
              ? (entry.rejectedBy.name ?? '')
              : '',
          winningVendorId,
          total: entry.amount ?? null,
        },
      ];
    })
    .sort((a, b) => (a.rejectedAt ?? '').localeCompare(b.rejectedAt ?? ''));

const toProcurement = (dto: PurchaseRequestDto): Procurement => {
  const base = dto.procurement;
  const view = dto.procurementView;
  const rejections = toProcurementRejections(base?.rejectionHistory);
  const totals: Record<string, QuoteTotals> = {};
  (view?.quotes ?? []).forEach((entry) => {
    const quote = base?.quotes?.find((candidate) => candidate._id === entry.id);
    const taxNames = new Map(
      (quote?.lines ?? []).flatMap((line) =>
        (line.taxes ?? []).flatMap((tax) =>
          typeof tax === 'string' || !tax.name ? [] : [[tax.id, tax.name] as const]
        )
      )
    );
    totals[entry.id] = {
      complete: Boolean(entry.complete),
      rejected: Boolean(entry.rejected),
      schedule: toSchedule(entry.termSchedule),
      subtotal: entry.subtotal ?? 0,
      discountAmount: entry.discountAmount ?? 0,
      taxAmount: entry.taxAmount ?? 0,
      taxDetails: toPurchaseTaxDetails(entry.taxDetails).map((detail) => ({
        ...detail,
        name: detail.name || taxNames.get(detail.id) || '',
      })),
      shippingAmount: entry.shippingAmount ?? 0,
      total: entry.total ?? 0,
      score: entry.score ?? null,
      vendorOrders: entry.vendorHistory?.orders ?? 0,
      vendorLastOrderDate: toDateOrNull(entry.vendorHistory?.lastOrderDate),
    };
  });
  return {
    route: base?.route ?? null,
    rejectKind: toRejectKind(base?.rejectKind) ?? rejections.at(-1)?.kind ?? null,
    revisionNote: base?.revisionNote ?? '',
    rejections,
    rejectedWinners: toRejectedWinners(view?.rejectedWinners),
    status: (base?.status ?? 'DRAFT') as ProcurementStatus,
    singleReason: base?.singleReason ?? '',
    belowMinQuotesReason: base?.belowMinQuotesReason ?? '',
    winnerId: base?.winner ?? null,
    reason: base?.reason ?? '',
    negotiationNote: base?.negotiationNote ?? '',
    negotiationAttachments: toAttachments(base?.negotiationAttachments),
    quotes: (base?.quotes ?? []).map(toQuote),
    totals,
    cheapestVendorId: view?.cheapestVendor ?? null,
    estimatedValue: view?.estimatedValue ?? 0,
    minQuotes: view?.minQuotes ?? 1,
    biddingNumber: view?.biddingNumber ?? '',
    submitErrors: view?.submitErrors ?? [],
    scoreCriteria: view?.scoreCriteria ?? [],
    approvalPreview: (view?.approvalPreview ?? []).map((level) => ({
      name: level.name,
      mode: level.mode,
      roles: level.roles,
    })),
    approval: toApproval(dto),
  };
};

const toOrderRef = (dto: OrderRefDto): OrderRef => ({
  id: dto.id,
  number: dto.transactionNumber,
  isService: Boolean(dto.isService),
  total: dto.total ?? 0,
  status: dto.status,
});

const documentBase = (dto: DocumentDto) => ({
  id: dto.id,
  number: dto.transactionNumber,
  date: toDate(dto.transactionDate),
  memo: dto.memo ?? '',
  createdById: dto.createdBy,
  createdAt: dto.createdAt,
  attachments: toAttachments(dto.attachments),
});

export const toPurchaseRequest = (dto: PurchaseRequestDto): PurchaseRequest => ({
  ...documentBase(dto),
  status: dto.status as PurchaseRequestStatus,
  statusLabel: dto.statusLabel ?? '',
  requiredDate: toDateOrNull(dto.requiredDate),
  department: dto.department ? { id: dto.department.id, name: dto.department.name } : null,
  purpose: dto.purpose ?? '',
  deliveryWarehouse: dto.deliveryWarehouse
    ? {
        id: dto.deliveryWarehouse.id,
        code: dto.deliveryWarehouse.code ?? '',
        name: dto.deliveryWarehouse.name ?? '',
      }
    : null,
  iom: {
    number: dto.iom?.number ?? '',
    date: toDateOrNull(dto.iom?.date),
    attachments: toAttachments(dto.iom?.attachments),
  },
  requester: toUser(dto.requesterInfo),
  verifiedBy: toUser(dto.verifiedByInfo),
  returnedBy: toUser(dto.returnedByInfo),
  returnNote: dto.returnNote ?? '',
  cancelReason: dto.cancelReason ?? '',
  items: dto.items.map(toRequestItem),
  paymentStages: dto.paymentStages ?? [],
  isOwner: Boolean(dto.isOwner),
  requestApproval: toApproval({ ...dto.requestApproval, ...dto.requestApprovalView }),
  route: dto.procurement?.route ?? null,
  procurement: toProcurement(dto),
  orders: (dto.purchaseOrderRefs ?? []).map(toOrderRef),
  readyForOrder: Boolean(dto.readyForOrder),
});

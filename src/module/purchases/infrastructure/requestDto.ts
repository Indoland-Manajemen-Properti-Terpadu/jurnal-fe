import type {
  ApprovalFieldsDto,
  AttachmentDto,
  DocumentDto,
  PartyDto,
  PurchaseTaxDetailDto,
  ProductDto,
} from '@/module/purchases/infrastructure/purchaseDto';
import type { ProcurementRejectKind } from '@/module/purchases/domain/procurement';

export interface UserInfoDto {
  id: string;
  name?: string | null;
  email?: string | null;
  title?: string | null;
}

export interface RequestItemDto {
  _id: string;
  product?: ProductDto | null;
  kind: 'GOODS' | 'SERVICE';
  description?: string | null;
  specification?: string | null;
  quantity: number;
  unit?: { id: string; name?: string | null } | null;
}

/** An FPPBJ as the list and the detail return it; the detail adds `verifiedByInfo`. */
export interface TermSnapshotDto {
  paymentTerm?: string | null;
  name?: string | null;
  advanceType?: 'none' | 'partial' | 'full' | null;
  billingSplit?: 'single' | 'milestone' | 'recurring' | null;
  hasDueTerm?: boolean | null;
  hasRetention?: boolean | null;
  advancePercent?: number | null;
  installments?: number | null;
  installmentPercents?: number[] | null;
  dueDays?: number | null;
  periods?: number | null;
  periodUnit?: 'monthly' | 'quarterly' | 'semiannual' | 'yearly' | null;
  retentionPercent?: number | null;
  maintenanceDuration?: number | null;
  maintenanceUnit?: 'day' | 'month' | 'year' | null;
  maintenanceMonths?: number | null;
}

export interface QuoteLineDto {
  requestItem: string;
  unitPrice: number;
  finalPrice?: number | null;
  specification?: string | null;
  tax?: { id: string; name?: string | null } | null;
  taxes?: ({ id: string; name?: string | null } | string)[] | null;
}

export interface QuoteDto {
  _id: string;
  vendor: PartyDto;
  quotationNumber?: string | null;
  validUntil?: string | null;
  description?: string | null;
  attachments?: AttachmentDto[] | null;
  paymentTerm?: string | null;
  termSnapshot?: TermSnapshotDto | null;
  leadDays?: number | null;
  warranty?: string | null;
  withReceipt?: boolean | null;
  isPriceIncludeTax?: boolean | null;
  discountType?: 'nominal' | 'percentage' | null;
  discountValue?: number | null;
  discountAmount?: number | null;
  shippingAmount?: number | null;
  lines?: QuoteLineDto[] | null;
  scores?: Partial<Record<'price' | 'spec' | 'delivery' | 'term', number | null>> | null;
}

export interface ProcurementDto {
  route?: 'BIDDING' | 'SINGLE' | null;
  status?: string | null;
  rejectKind?: ProcurementRejectKind | null;
  revisionNote?: string | null;
  rejectionHistory?: ProcurementRejectionDto[] | null;
  singleReason?: string | null;
  belowMinQuotesReason?: string | null;
  winner?: string | null;
  reason?: string | null;
  negotiationNote?: string | null;
  negotiationAttachments?: AttachmentDto[] | null;
  quotes?: QuoteDto[] | null;
}

/** A saved approval rejection from `procurement.rejectionHistory`. */
export interface ProcurementRejectionDto {
  rejectKind?: ProcurementRejectKind | null;
  reason?: string | null;
  rejectedAt?: string | null;
  rejectedBy?: string | UserInfoDto | null;
  winner?: string | { id?: string | null } | null;
  amount?: number | null;
  snapshot?: unknown;
}

/** A winner an approver turned down; the vendor can no longer be chosen. */
export interface RejectedWinnerDto {
  vendor: string;
  route?: string | null;
  amount?: number | null;
  reason?: string | null;
  rejectedAt?: string | null;
  rejectedBy?: string | null;
  rejectedByInfo?: UserInfoDto | null;
}

export interface ProcurementViewDto {
  biddingNumber?: string | null;
  rejectedWinners?: RejectedWinnerDto[] | null;
  quotes?:
    | {
        id: string;
        /** The quote's vendor was turned down by an approver earlier. */
        rejected?: boolean | null;
        termSchedule?: {
          rows?:
            | {
                kind: 'ADVANCE' | 'TERM' | 'PERIOD' | 'RETENTION' | 'FULL';
                seq?: number | null;
                of?: number | null;
                label?: string | null;
                percent?: number | null;
                amount?: number | null;
                retentionAmount?: number | null;
                withheld?: boolean | null;
              }[]
            | null;
          percent?: number | null;
          amount?: number | null;
          advanceAmount?: number | null;
          advancePercent?: number | null;
          afterAdvanceAmount?: number | null;
          afterAdvancePercent?: number | null;
          retentionAmount?: number | null;
        } | null;
        complete?: boolean | null;
        subtotal?: number | null;
        discountAmount?: number | null;
        taxAmount?: number | null;
        taxDetails?: PurchaseTaxDetailDto[] | null;
        shippingAmount?: number | null;
        total?: number | null;
        score?: number | null;
        vendorHistory?: { orders?: number | null; lastOrderDate?: string | null } | null;
      }[]
    | null;
  cheapestVendor?: string | null;
  estimatedValue?: number | null;
  minQuotes?: number | null;
  submitErrors?: string[] | null;
  scoreCriteria?:
    | { key: 'price' | 'spec' | 'delivery' | 'term'; label: string; weight: number }[]
    | null;
  approvalPreview?: { name: string; mode: 'ANY' | 'ALL'; roles: string[] }[] | null;
}

export interface OrderRefDto {
  id: string;
  transactionNumber: string;
  isService?: boolean | null;
  total?: number | null;
  status: string;
}

export interface PurchaseRequestDto extends DocumentDto, ApprovalFieldsDto {
  requestApproval?: ApprovalFieldsDto | null;
  requestApprovalView?: Pick<ApprovalFieldsDto, 'canDecide' | 'pendingApprovers'> | null;
  status: string;
  statusLabel?: string | null;
  requiredDate?: string | null;
  department?: { id: string; name: string } | null;
  deliveryWarehouse?: { id: string; code?: string | null; name?: string | null } | null;
  purpose?: string | null;
  iom?: {
    number?: string | null;
    date?: string | null;
    attachments?: AttachmentDto[] | null;
  } | null;
  requesterInfo?: UserInfoDto | null;
  verifiedByInfo?: UserInfoDto | null;
  returnedByInfo?: UserInfoDto | null;
  returnNote?: string | null;
  cancelReason?: string | null;
  items: RequestItemDto[];
  paymentStages?: { label: string }[] | null;
  isOwner?: boolean | null;
  procurement?: ProcurementDto | null;
  procurementView?: ProcurementViewDto | null;
  purchaseOrderRefs?: OrderRefDto[] | null;
  readyForOrder?: boolean | null;
}

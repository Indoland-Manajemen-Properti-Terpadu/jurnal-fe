import type { PurchaseTaxDetail } from '@/module/purchases/domain/procurement';
import type { PurchaseTaxDetailDto } from '@/module/purchases/infrastructure/purchaseDto';
import { toPurchaseTaxDetails } from '@/module/purchases/infrastructure/purchaseMappers';

export interface BillPreview {
  /** DPP: the amount before tax, after any discount. */
  taxBase: number;
  taxAmount: number;
  taxDetails?: PurchaseTaxDetail[];
  /** The comparable total, or null if the service did not return it. */
  total: number | null;
  withholdingAmount: number;
  retentionAmount: number;
  /** What the bill adds to payables. */
  finalAmount: number;
  advanceDeductionAmount?: number | null;
  payableAfterAdvance?: number | null;
  advanceApplications?: unknown[] | null;
  paymentStages?: { label: string }[];
  dueDate: string | null;
  /** Decimal places the server uses when comparing the vendor invoice total. */
  precision: number | null;
  /** Server eligibility for a price change on an ADVANCE-only CBD bill. */
  advanceOnlyPriceChangeEligible: boolean;
  priceChangePending: boolean;
  pendingPriceChange: {
    id: string;
    purchaseOrderId: string;
    purchaseOrderNumber: string;
  } | null;
}

export interface BillPreviewDto {
  taxBase?: number | null;
  taxAmount?: number | null;
  taxDetails?: PurchaseTaxDetailDto[] | null;
  items?: { taxDetails?: PurchaseTaxDetailDto[] | null }[] | null;
  total?: number | null;
  withholdingAmount?: number | null;
  retentionAmount?: number | null;
  finalAmount?: number | null;
  advanceDeductionAmount?: number | null;
  payableAfterAdvance?: number | null;
  advanceApplications?: unknown[] | null;
  paymentStages?: { label: string }[] | null;
  dueDate?: string | null;
  precision?: number | null;
  advanceOnlyPriceChangeEligible?: boolean | null;
  priceChangePending?: boolean | null;
  pendingPriceChange?: {
    id: string;
    purchaseOrder:
      | string
      | { id: string; transactionNumber?: string | null; number?: string | null }
      | null;
  } | null;
}

const finiteOrNull = (value: number | null | undefined): number | null =>
  typeof value === 'number' && Number.isFinite(value) ? value : null;

const pendingPriceChangeRef = (dto: BillPreviewDto['pendingPriceChange']) => {
  if (!dto) return null;
  const order = dto.purchaseOrder;
  const purchaseOrderId = typeof order === 'string' ? order : (order?.id ?? '');
  if (!purchaseOrderId) return null;
  return {
    id: dto.id,
    purchaseOrderId,
    purchaseOrderNumber:
      typeof order === 'string' ? '' : (order?.transactionNumber ?? order?.number ?? ''),
  };
};

export const toBillPreview = (dto: BillPreviewDto): BillPreview => {
  const total = finiteOrNull(dto.total);
  const rawPrecision = dto.precision;
  const precision =
    typeof rawPrecision === 'number' &&
    Number.isInteger(rawPrecision) &&
    rawPrecision >= 0 &&
    rawPrecision <= 4
      ? rawPrecision
      : null;
  const pendingPriceChange = pendingPriceChangeRef(dto.pendingPriceChange);
  const details = toPurchaseTaxDetails(
    dto.taxDetails ?? dto.items?.flatMap((item) => item.taxDetails ?? [])
  );
  const taxDetails = [
    ...details
      .reduce((grouped, detail) => {
        const key = detail.id || `${detail.name}:${detail.rate}:${detail.impact}`;
        const existing = grouped.get(key);
        grouped.set(
          key,
          existing
            ? {
                ...existing,
                dppAmount: existing.dppAmount + detail.dppAmount,
                amount: existing.amount + detail.amount,
              }
            : detail
        );
        return grouped;
      }, new Map<string, PurchaseTaxDetail>())
      .values(),
  ];
  return {
    taxBase: finiteOrNull(dto.taxBase) ?? 0,
    taxAmount: finiteOrNull(dto.taxAmount) ?? 0,
    taxDetails,
    total,
    withholdingAmount: finiteOrNull(dto.withholdingAmount) ?? 0,
    retentionAmount: finiteOrNull(dto.retentionAmount) ?? 0,
    finalAmount: finiteOrNull(dto.finalAmount) ?? total ?? 0,
    advanceDeductionAmount: finiteOrNull(dto.advanceDeductionAmount),
    payableAfterAdvance: finiteOrNull(dto.payableAfterAdvance),
    advanceApplications: dto.advanceApplications ?? null,
    paymentStages: dto.paymentStages ?? [],
    dueDate: dto.dueDate ? dto.dueDate.slice(0, 10) : null,
    precision,
    advanceOnlyPriceChangeEligible: dto.advanceOnlyPriceChangeEligible === true,
    priceChangePending: dto.priceChangePending ?? Boolean(dto.pendingPriceChange),
    pendingPriceChange,
  };
};

import type { PaymentRequest } from '@/module/purchases/domain/paymentRequest';
import type { DocumentDto } from '@/module/purchases/infrastructure/purchaseDto';
import type { PaymentRequestDto } from '@/module/purchases/infrastructure/paymentRequestDto';
import {
  toApproval,
  toAttachments,
  toDate,
  toDateOrNull,
  toParty,
  refId,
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

/** Map funding fields and related documents on a Payment Request detail. */
export const toPaymentRequest = (dto: PaymentRequestDto): PaymentRequest => ({
  ...base(dto),
  statusLabel: dto.statusLabel ?? '',
  kindLabel: dto.kindLabel ?? '',
  kind: dto.kind,
  status: dto.status as PaymentRequest['status'],
  vendor: dto.vendor ? toParty(dto.vendor) : null,
  isMultiVendor: dto.isMultiVendor === true,
  vendorTotals: (dto.vendorTotals ?? []).map((total) => ({
    vendorId: total.vendor,
    vendorName: total.vendorName ?? '',
    amount: total.amount,
    billCount: total.billCount ?? 0,
    voucher: total.voucher
      ? {
          id: total.voucher.id,
          number: total.voucher.transactionNumber ?? '',
          status: total.voucher.status ?? '',
        }
      : null,
  })),
  vendorBankAccounts: (dto.vendorBankAccounts ?? []).map((vendor) => ({
    vendorId: vendor.vendor,
    vendorName: vendor.vendorName ?? '',
    bankAccounts: (vendor.bankAccounts ?? []).map((account) => ({
      bankName: account.bankName ?? '',
      branch: account.branch ?? '',
      accountNumber: account.accountNumber ?? '',
      accountHolder: account.accountHolder ?? '',
    })),
  })),
  amount: dto.amount,
  paymentStages: dto.paymentStages ?? [],
  dueDate: toDateOrNull(dto.dueDate),
  paymentSchedule: toDateOrNull(dto.paymentSchedule),
  depositAccountId: refId(dto.depositAccount) || null,
  depositAccount:
    dto.depositAccount && typeof dto.depositAccount === 'object'
      ? {
          id: dto.depositAccount.id,
          name: dto.depositAccount.name ?? '',
          accountNumber: dto.depositAccount.accountNumber ?? '',
        }
      : null,
  fundingTransferJournalIds: (dto.fundingTransferRefs ?? [])
    .map((transfer) => refId(transfer.journal))
    .filter(Boolean),
  funding: dto.funding
    ? {
        account:
          dto.funding.account && typeof dto.funding.account === 'object'
            ? {
                id: dto.funding.account.id,
                name: dto.funding.account.name ?? '',
                accountNumber: dto.funding.account.accountNumber ?? '',
              }
            : null,
        balance: dto.funding.balance ?? null,
        needed: dto.funding.needed ?? dto.amount,
        shortage: dto.funding.shortage ?? 0,
        sufficient: dto.funding.sufficient === true,
      }
    : null,
  fundingTransferRefs: (dto.fundingTransferRefs ?? []).flatMap((transfer) => {
    const journalId = refId(transfer.journal);
    return journalId
      ? [
          {
            journalId,
            transactionNumber: transfer.transactionNumber ?? '',
            transactionDate: transfer.transactionDate ?? null,
            createdAt:
              transfer.createdAt ??
              (typeof transfer.journal === 'object' ? (transfer.journal.createdAt ?? null) : null),
            status: transfer.status ?? '',
            amount: transfer.amount ?? 0,
          },
        ]
      : [];
  }),
  order: dto.purchaseOrderRef
    ? {
        id: dto.purchaseOrderRef.id,
        number: dto.purchaseOrderRef.transactionNumber ?? '',
        isService: Boolean(dto.purchaseOrderRef.isService),
        total: dto.purchaseOrderRef.total ?? 0,
        status: dto.purchaseOrderRef.status ?? '',
      }
    : null,
  saleReturn: dto.saleReturnRef
    ? { id: dto.saleReturnRef.id, number: dto.saleReturnRef.transactionNumber ?? '' }
    : null,
  items: (dto.itemRefs ?? []).map((line) => ({
    amount: line.amount,
    sourceStage: line.sourceStage,
    vendorId: line.vendor ?? dto.vendor?.id ?? '',
    paymentStages: line.paymentStages ?? [],
    bill: {
      id: line.bill.id,
      number: line.bill.transactionNumber ?? '',
      vendorInvoiceNumber: line.bill.vendorInvoiceNumber ?? '',
      dueDate: toDateOrNull(line.bill.dueDate),
      finalAmount: line.bill.finalAmount ?? 0,
      remainingAmount: line.bill.remainingAmount ?? 0,
      status: line.bill.status ?? '',
    },
  })),
  advanceAccountId: dto.advanceAccount ?? null,
  advanceAppliedAmount: dto.advanceAppliedAmount ?? 0,
  voucher: dto.paymentVoucherRef
    ? {
        id: dto.paymentVoucherRef.id,
        number: dto.paymentVoucherRef.transactionNumber ?? '',
        status: dto.paymentVoucherRef.status ?? '',
        totalAmount: dto.paymentVoucherRef.totalAmount ?? 0,
        paidAt: dto.paymentVoucherRef.paidAt ?? null,
      }
    : null,
  cancelReason: dto.cancelReason ?? null,
  approval: toApproval(dto),
});

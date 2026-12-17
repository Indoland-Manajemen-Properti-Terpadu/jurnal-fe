import type { ApprovalFieldsDto, DocumentDto, IdOr, PartyDto } from './purchaseDto';

export interface PaymentRequestDto extends DocumentDto, ApprovalFieldsDto {
  statusLabel?: string | null;
  kindLabel?: string | null;
  kind: 'DP' | 'SETTLEMENT' | 'SALE_RETURN_REFUND';
  status: string;
  vendor?: PartyDto | null;
  isMultiVendor?: boolean | null;
  vendorTotals?:
    | {
        vendor: string;
        vendorName?: string | null;
        amount: number;
        billCount?: number | null;
        voucher?: { id: string; transactionNumber?: string | null; status?: string | null } | null;
      }[]
    | null;
  vendorBankAccounts?:
    | {
        vendor: string;
        vendorName?: string | null;
        bankAccounts?:
          | {
              bankName?: string | null;
              branch?: string | null;
              accountNumber?: string | null;
              accountHolder?: string | null;
            }[]
          | null;
      }[]
    | null;
  amount: number;
  paymentSchedule?: string | null;
  depositAccount?: IdOr<{ id: string; name?: string | null; accountNumber?: string | null }> | null;
  funding?: {
    account?: IdOr<{ id: string; name?: string | null; accountNumber?: string | null }> | null;
    balance?: number | null;
    needed?: number | null;
    shortage?: number | null;
    sufficient?: boolean | null;
  } | null;
  fundingTransferRefs?:
    | {
        journal: IdOr<{ id: string; createdAt?: string | null }>;
        transactionNumber?: string | null;
        transactionDate?: string | null;
        createdAt?: string | null;
        status?: string | null;
        amount?: number | null;
      }[]
    | null;
  paymentStages?: { label: string }[] | null;
  dueDate?: string | null;
  advanceAccount?: string | null;
  advanceAppliedAmount?: number | null;
  cancelReason?: string | null;
  purchaseOrderRef?: {
    id: string;
    transactionNumber?: string | null;
    isService?: boolean | null;
    total?: number | null;
    status?: string | null;
  } | null;
  saleReturnRef?: { id: string; transactionNumber?: string | null } | null;
  paymentVoucherRef?: {
    id: string;
    transactionNumber?: string | null;
    totalAmount?: number | null;
    status?: string | null;
    paidAt?: string | null;
  } | null;
  itemRefs?:
    | {
        amount: number;
        sourceStage?: string | null;
        vendor?: string | null;
        voucher?: { id: string } | null;
        bill: {
          id: string;
          transactionNumber?: string | null;
          vendorInvoiceNumber?: string | null;
          dueDate?: string | null;
          finalAmount?: number | null;
          remainingAmount?: number | null;
          status?: string | null;
        };
        paymentStages?: { label: string }[] | null;
      }[]
    | null;
}

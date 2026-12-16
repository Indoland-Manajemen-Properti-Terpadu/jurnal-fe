import { roundToCents } from '../domain/saleMoney';
import type { ReturnFormValues } from '../domain/saleReturnForm';

const items = (values: ReturnFormValues) =>
  values.lines
    .filter((line) => line.returnQty > 0)
    .map((line) => ({ saleItem: line.saleItem, quantity: line.returnQty }));

/** Create body: the invoice is chosen once and never sent again on an edit. */
export const buildReturnCreateBody = (values: ReturnFormValues) => ({
  sale: values.sale,
  ...(values.transactionNumber?.trim()
    ? { transactionNumber: values.transactionNumber.trim() }
    : {}),
  transactionDate: values.transactionDate,
  reason: values.reason.trim(),
  settlement: values.settlement,
  memo: values.memo,
  items: items(values),
});

export const buildReturnUpdateBody = (values: ReturnFormValues) => ({
  ...(values.transactionNumber?.trim()
    ? { transactionNumber: values.transactionNumber.trim() }
    : {}),
  transactionDate: values.transactionDate,
  reason: values.reason.trim(),
  settlement: values.settlement,
  memo: values.memo,
  items: items(values),
});

export interface ApplyCreditInput {
  /** The invoice the credit pays. */
  sale: string;
  amount: number;
  appliedAt: string;
  memo?: string;
}

export const buildApplyBody = (input: ApplyCreditInput) => ({
  sale: input.sale,
  amount: roundToCents(input.amount),
  appliedAt: input.appliedAt,
  ...(input.memo?.trim() ? { memo: input.memo.trim() } : {}),
});

export interface RefundInput {
  requestKey: string;
  depositAccount: string;
  paymentSchedule: string;
  recipientBank: {
    bankName: string;
    accountNumber: string;
    accountHolder: string;
  };
  reason: string;
  amount: number;
}

export const buildRefundBody = (input: RefundInput) => ({
  requestKey: input.requestKey,
  depositAccount: input.depositAccount,
  paymentSchedule: input.paymentSchedule,
  recipientBank: {
    bankName: input.recipientBank.bankName.trim(),
    accountNumber: input.recipientBank.accountNumber.trim(),
    accountHolder: input.recipientBank.accountHolder.trim(),
  },
  reason: input.reason.trim(),
  amount: roundToCents(input.amount),
});

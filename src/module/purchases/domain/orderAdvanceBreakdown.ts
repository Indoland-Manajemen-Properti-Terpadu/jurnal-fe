import { sumMinor, toMinor } from '@/lib/money/money';
import type { OrderItem } from '@/module/purchases/domain/purchaseDocuments';

export type AdvanceLineAmounts = Pick<OrderItem, 'amount' | 'discountAmount' | 'taxAmount'>;

/** The line price and tax base are different from the advance payable, which includes VAT. */
export const orderAdvanceBreakdown = (lines: AdvanceLineAmounts[]) => {
  const price = sumMinor(lines.map((line) => toMinor(line.amount)));
  const discount = sumMinor(lines.map((line) => toMinor(line.discountAmount)));
  return {
    price,
    discount,
    net: sumMinor([price, -discount]),
    tax: sumMinor(lines.map((line) => toMinor(line.taxAmount))),
  };
};

/** A percentage of integer minor units; the ratio itself is only used for display. */
export const advancePaidPercent = (paidAmount: number, amount: number): number => {
  const total = toMinor(amount);
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, (toMinor(paidAmount) / total) * 100));
};

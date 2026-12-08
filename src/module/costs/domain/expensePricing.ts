import { fromMinor, toMinor } from '@/lib/money/money';
import type { ExpenseDraftInput, ExpenseDraftPreviewInput } from '@/module/costs/domain/expense';

const PPN_RATE_FACTOR = 111;

const toTaxInclusiveGross = (
  gross: number | '',
  ppn: boolean,
  priceIncludesTax: boolean
): number => {
  const amount = Number(gross || 0);
  if (!ppn || priceIncludesTax || amount === 0) return amount;

  const baseMinor = toMinor(amount);
  const numerator = baseMinor * PPN_RATE_FACTOR;
  if (!Number.isSafeInteger(numerator) || numerator > Number.MAX_SAFE_INTEGER - 50) {
    throw new RangeError(`Amount out of range: ${amount}`);
  }

  const inclusiveMinor = Math.floor((numerator + 50) / 100);
  return Number(fromMinor(inclusiveMinor));
};

export const toExpenseDraftApiInput = (
  input: ExpenseDraftInput,
  priceIncludesTax: boolean
): ExpenseDraftInput => ({
  ...input,
  lines: input.lines.map((line) => ({
    ...line,
    gross: toTaxInclusiveGross(line.gross, line.ppn, priceIncludesTax),
  })),
});

export const toExpenseDraftPreviewApiInput = (
  input: ExpenseDraftPreviewInput,
  priceIncludesTax: boolean
): ExpenseDraftPreviewInput => ({
  ...input,
  lines: input.lines.map((line) => ({
    ...line,
    gross: toTaxInclusiveGross(line.gross, line.ppn, priceIncludesTax),
  })),
});

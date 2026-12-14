import { fromMinor, toMinor } from '@/lib/money/money';
import type { ExpenseDraftInput, ExpenseDraftPreviewInput } from '@/module/costs/domain/expense';
import type { ConfiguredTax } from './expenseTax';

const toTaxInclusiveGross = (
  gross: number | '',
  ppnRate: number,
  priceIncludesTax: boolean
): number => {
  const amount = Number(gross || 0);
  if (ppnRate <= 0 || priceIncludesTax || amount === 0) return amount;

  const baseMinor = toMinor(amount);
  const numerator = Math.round(baseMinor * (100 + ppnRate));
  if (!Number.isSafeInteger(numerator) || numerator > Number.MAX_SAFE_INTEGER - 50) {
    throw new RangeError(`Amount out of range: ${amount}`);
  }

  const inclusiveMinor = Math.floor((numerator + 50) / 100);
  return Number(fromMinor(inclusiveMinor));
};

const taxRateFor = (taxes: readonly ConfiguredTax[], id: string): number => {
  const tax = taxes.find((item) => item.id === id);
  if (!tax) return 0;
  return (Number(tax.rate) * Number(tax.dppNumerator || 1)) / Number(tax.dppDenominator || 1);
};

export const toExpenseDraftApiInput = (
  input: ExpenseDraftInput,
  priceIncludesTax: boolean,
  taxes: readonly ConfiguredTax[] = []
): ExpenseDraftInput => ({
  ...input,
  lines: input.lines.map((line) => ({
    ...line,
    gross: toTaxInclusiveGross(line.gross, taxRateFor(taxes, line.ppnTax), priceIncludesTax),
  })),
});

export const toExpenseDraftPreviewApiInput = (
  input: ExpenseDraftPreviewInput,
  priceIncludesTax: boolean,
  taxes: readonly ConfiguredTax[] = []
): ExpenseDraftPreviewInput => ({
  ...input,
  lines: input.lines.map((line) => ({
    ...line,
    gross: toTaxInclusiveGross(line.gross, taxRateFor(taxes, line.ppnTax), priceIncludesTax),
  })),
});

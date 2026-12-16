import { sumMinor } from '@/lib/money/money';
import type { TaxRef } from '@/module/purchases/domain/purchaseCommon';
import { isNumber, safeMinor, type QuoteFormValues } from '@/module/purchases/domain/quoteForm';

export interface QuoteEstimate {
  subtotal: number;
  discount: number;
  tax: number;
  taxDetails: { id: string; name: string; amount: number; impact: 'add' | 'deduct' }[];
  shipping: number;
  total: number;
}

type Fraction = { num: bigint; den: bigint };
const add = (a: Fraction, b: Fraction): Fraction => ({
  num: a.num * b.den + b.num * a.den,
  den: a.den * b.den,
});
const round = (num: bigint, den: bigint): bigint => (num + den / 2n) / den;

/** Rate and DPP ratio as an exact decimal fraction; money remains integer minor units. */
const factor = (tax: TaxRef): Fraction => {
  const [whole, decimal = ''] = String(tax.rate).split('.');
  const scale = 10n ** BigInt(decimal.length);
  const rate = BigInt(whole || '0') * scale + BigInt(decimal || '0');
  const numerator = BigInt(tax.dppNumerator ?? 1);
  const denominator = BigInt(tax.dppDenominator ?? 1);
  return { num: rate * numerator, den: scale * 100n * denominator };
};

/** Live estimate only. The saved quote and its schedule use the service's totals. */
export const estimateQuote = (
  values: QuoteFormValues,
  taxes: Record<string, TaxRef | number>
): QuoteEstimate => {
  const gross = values.lines.map((line) =>
    isNumber(line.unitPrice) ? Math.round(safeMinor(line.unitPrice) * line.quantity) : 0
  );
  const subtotal = sumMinor(gross);
  const entered = isNumber(values.discountValue) ? values.discountValue : 0;
  const discount =
    values.discountType === 'percentage'
      ? Math.round((subtotal * entered) / 100)
      : safeMinor(entered);
  const shipping = isNumber(values.shippingAmount) ? safeMinor(values.shippingAmount) : 0;
  const details = new Map<string, QuoteEstimate['taxDetails'][number]>();
  values.lines.forEach((line, index) => {
    const share = subtotal > 0 ? Math.round((discount * gross[index]) / subtotal) : 0;
    const enteredLine = Math.max(0, gross[index] - share);
    const chosen = (line.taxIds ?? (line.taxId ? [line.taxId] : [])).flatMap((id) => {
      const raw = taxes[id];
      if (raw === undefined) return [];
      return [{ id, tax: typeof raw === 'number' ? { id, name: id, rate: raw } : raw }];
    });
    const combined = chosen.reduce<Fraction>(
      (sum, { tax }) => {
        const part = factor(tax);
        return add(sum, tax.purchaseImpact === 'deduct' ? { ...part, num: -part.num } : part);
      },
      { num: 0n, den: 1n }
    );
    const base =
      values.isPriceIncludeTax && combined.den + combined.num > 0n
        ? Number(round(BigInt(enteredLine) * combined.den, combined.den + combined.num))
        : enteredLine;
    chosen.forEach(({ id, tax }) => {
      const part = factor(tax);
      const unsigned = Number(round(BigInt(base) * part.num, part.den));
      const amount = tax.purchaseImpact === 'deduct' ? -unsigned : unsigned;
      const existing = details.get(id);
      details.set(id, {
        id,
        name: tax.name,
        impact: tax.purchaseImpact === 'deduct' ? 'deduct' : 'add',
        amount: (existing?.amount ?? 0) + amount,
      });
    });
  });
  const taxDetails = [...details.values()];
  const tax = sumMinor(taxDetails.map((detail) => detail.amount));
  const base = subtotal - discount;
  return {
    subtotal,
    discount,
    tax,
    taxDetails,
    shipping,
    total: (values.isPriceIncludeTax ? base : base + tax) + shipping,
  };
};

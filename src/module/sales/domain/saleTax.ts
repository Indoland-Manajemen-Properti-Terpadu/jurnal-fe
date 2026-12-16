import type { Tax } from '@/module/settings';

export type SaleTaxChoice = {
  value: string;
  label: string;
  rate: number;
  effect: 'add' | 'deduct';
};

/** Legacy PPh records have no taxType; keep their established withholding behavior. */
export const saleTaxEffect = (tax: Tax): 'add' | 'deduct' =>
  tax.taxType === 'other' || tax.taxType === 'pph' || (!tax.taxType && /pph/i.test(tax.name))
    ? 'deduct'
    : 'add';

export const saleTaxChoices = (taxes: Tax[]): SaleTaxChoice[] =>
  taxes
    .filter((tax) => tax.isActive !== false)
    .map((tax) => {
      const effect = saleTaxEffect(tax);
      const rate = (tax.rate * (tax.dppNumerator || 1)) / (tax.dppDenominator || 1);
      return {
        value: tax.id,
        label: `${tax.name} (${effect === 'add' ? '+' : '−'}${rate}%)`,
        rate,
        effect,
      };
    });

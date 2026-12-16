import type { SaleTotals } from '@/module/sales/domain/saleTotals';
import type { WizardTotalRow } from './WizardTotals';

/** New per-line taxes and old invoice-level withholding share the same summary band. */
export const saleTaxTotalRows = (
  totals: SaleTotals,
  vatLabel: string,
  withholdingLabel: string
): WizardTotalRow[] => [
  ...(totals.taxRows
    ? totals.taxRows.map((tax) => ({
        label: tax.label,
        value: tax.effect === 'deduct' ? -tax.amount : tax.amount,
        showSign: true,
        hidden: !tax.amount,
      }))
    : [{ label: vatLabel, value: totals.taxTotal, hidden: !totals.taxTotal }]),
  ...(totals.withholdingAmount && !totals.taxRows?.some((tax) => tax.effect === 'deduct')
    ? [{ label: withholdingLabel, value: -totals.withholdingAmount }]
    : []),
];

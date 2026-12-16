import { useTranslation } from '@/i18n';
import type { PurchaseTaxDetail } from '@/module/purchases/domain/procurement';
import {
  MoneyRows,
  type MoneyRow,
} from '@/module/purchases/presentation/components/shared/MoneyRows';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';

interface ValueFigures {
  amount: number;
  discountAmount: number;
  net: number;
  taxAmount: number;
  taxDetails?: PurchaseTaxDetail[];
  withholdingAmount: number;
  finalAmount: number;
}

/** The value of a return in the order the books follow: goods, discount, net, tax, withholding. */
export const ReturnValueRows = ({
  figures,
  ns,
}: Readonly<{ figures: ValueFigures; ns: 'returns.form' | 'returns.detail' }>) => {
  const { t } = useTranslation('purchases');
  const rows: MoneyRow[] = [
    { label: t(`${ns}.amount`), amount: formatAmount(figures.amount) },
    ...(figures.discountAmount > 0
      ? [
          {
            label: t(`${ns}.discount`),
            amount: formatAmount(figures.discountAmount),
            minus: true,
            emphasis: 'muted' as const,
          },
        ]
      : []),
    { label: t(`${ns}.net`), amount: formatAmount(figures.net) },
    ...(figures.taxDetails?.length
      ? figures.taxDetails.map((detail) => ({
          label: `${detail.name} (DPP ${formatAmount(detail.dppAmount)})`,
          amount: formatAmount(Math.abs(detail.amount)),
          minus: detail.amount < 0,
          emphasis: 'muted' as const,
        }))
      : figures.taxAmount !== 0
        ? [
            {
              label: t(`${ns}.tax`),
              amount: formatAmount(Math.abs(figures.taxAmount)),
              minus: figures.taxAmount < 0,
              emphasis: 'muted' as const,
            },
          ]
        : []),
    ...(figures.withholdingAmount > 0 &&
    !figures.taxDetails?.some((detail) => detail.impact === 'deduct')
      ? [
          {
            label: t(`${ns}.withholding`),
            amount: formatAmount(figures.withholdingAmount),
            minus: true,
            emphasis: 'muted' as const,
          },
        ]
      : []),
    { label: t(`${ns}.final`), amount: formatAmount(figures.finalAmount), emphasis: 'total' },
  ];
  return <MoneyRows rows={rows} />;
};

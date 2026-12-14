import { IconCalculator } from '@tabler/icons-react';
import type { PurchaseTaxDetail } from '@/module/purchases/domain/procurement';
import { useTranslation } from '@/i18n';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import {
  SummaryRows,
  type SummaryRow,
} from '@/module/purchases/presentation/components/shared/SummaryRows';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';

interface AmountsCardProps {
  subtotal: number;
  discountAmount: number;
  taxAmount: number;
  taxDetails?: PurchaseTaxDetail[];
  withholdingAmount: number;
  retentionAmount?: number;
  subtotalLabel?: string;
  taxLabel?: string;
  /** Rows between the figures above and the closing band: what was returned, what was paid. */
  extra?: SummaryRow[];
  /** The band at the bottom: the total of an order, what a bill still owes. */
  closing: { label: string; value: number; tone?: 'default' | 'success' };
  subtitle: string;
}

/** "Ringkasan biaya" of an order or a bill, as in the reference web: rows, then one highlighted figure. */
export const AmountsCard = ({
  subtotal,
  discountAmount,
  taxAmount,
  taxDetails,
  withholdingAmount,
  retentionAmount = 0,
  subtotalLabel,
  taxLabel,
  extra = [],
  closing,
  subtitle,
}: Readonly<AmountsCardProps>) => {
  const { t } = useTranslation('purchases');
  const rows: SummaryRow[] = [
    { label: subtotalLabel ?? t('amounts.subtotal'), value: formatAmount(subtotal) },
    ...(discountAmount > 0
      ? [{ label: t('amounts.discount'), value: `-${formatAmount(discountAmount)}` }]
      : []),
    ...(taxDetails?.length
      ? taxDetails.map((detail) => ({
          label: `${detail.name} (${detail.impact === 'deduct' ? '−' : '+'}${detail.rate}%${detail.dppNumerator && detail.dppDenominator ? ` × DPP ${detail.dppNumerator}/${detail.dppDenominator}` : ''})`,
          value: `${detail.amount < 0 ? '−' : '+'}${formatAmount(Math.abs(detail.amount))}`,
        }))
      : taxAmount !== 0
        ? [
            {
              label: taxLabel ?? t('amounts.tax'),
              value: `${taxAmount < 0 ? '−' : '+'}${formatAmount(Math.abs(taxAmount))}`,
            },
          ]
        : []),
    ...(retentionAmount > 0
      ? [{ label: t('amounts.retention'), value: `-${formatAmount(retentionAmount)}` }]
      : []),
    ...(withholdingAmount > 0 && !taxDetails?.some((detail) => detail.impact === 'deduct')
      ? [{ label: t('amounts.withholding'), value: `-${formatAmount(withholdingAmount)}` }]
      : []),
    ...extra,
  ];
  return (
    <SectionCard
      icon={IconCalculator}
      label
      flush
      title={t('amounts.cardTitle')}
      subtitle={subtitle}
    >
      <SummaryRows
        rows={rows}
        total={{ label: closing.label, value: formatAmount(closing.value), tone: closing.tone }}
      />
    </SectionCard>
  );
};

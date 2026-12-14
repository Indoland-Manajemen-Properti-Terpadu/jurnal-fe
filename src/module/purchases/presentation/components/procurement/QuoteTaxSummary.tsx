import { Group, Stack, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { QuoteTotals } from '@/module/purchases/domain/procurement';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';

interface QuoteTaxSummaryProps {
  totals: QuoteTotals;
  totalLabel?: string;
  gap?: number | null;
}

/** The service's signed tax breakdown, shared by both procurement routes. */
export const QuoteTaxSummary = ({ totals, totalLabel, gap }: Readonly<QuoteTaxSummaryProps>) => {
  const { t } = useTranslation('purchases');
  const beforeTax = totals.total - totals.taxAmount - totals.shippingAmount;
  const row = (label: string, amount: string, emphasized = false, deduct = false) => (
    <Group key={label} justify="space-between" align="flex-start" gap="xs">
      <Text size="sm" fw={emphasized ? 700 : undefined} c={deduct ? 'red.7' : undefined}>
        {label}
      </Text>
      <Text size="sm" fw={emphasized ? 700 : undefined} c={deduct ? 'red.7' : undefined}>
        {amount}
      </Text>
    </Group>
  );

  return (
    <Stack gap={5}>
      {totals.discountAmount > 0 &&
        row(t('procurement.detail.subtotal'), formatAmount(totals.subtotal))}
      {totals.discountAmount > 0 &&
        row(t('procurement.detail.discount'), `−${formatAmount(totals.discountAmount)}`)}
      {row(t('procurement.quote.summaryBeforeTax'), formatAmount(beforeTax))}
      {(totals.taxDetails?.length ?? 0) > 0
        ? totals.taxDetails?.map((detail, index) => (
            <Group
              key={`${detail.id}-${index}`}
              justify="space-between"
              align="flex-start"
              gap="xs"
            >
              <div>
                <Text size="sm" c={detail.impact === 'deduct' ? 'red.7' : undefined}>
                  {detail.name} ({detail.impact === 'deduct' ? '−' : '+'}
                  {detail.rate}%
                  {detail.dppNumerator && detail.dppDenominator
                    ? ` × DPP ${detail.dppNumerator}/${detail.dppDenominator}`
                    : ''}
                  )
                </Text>
                <Text size="xs" c="dimmed">
                  DPP {formatAmount(detail.dppAmount)}
                </Text>
              </div>
              <Text size="sm" c={detail.impact === 'deduct' ? 'red.7' : undefined}>
                {detail.amount < 0 ? '−' : '+'}
                {formatAmount(Math.abs(detail.amount))}
              </Text>
            </Group>
          ))
        : totals.taxAmount !== 0 &&
          row(
            t('procurement.detail.taxAmount'),
            `${totals.taxAmount < 0 ? '−' : '+'}${formatAmount(Math.abs(totals.taxAmount))}`,
            false,
            totals.taxAmount < 0
          )}
      {totals.shippingAmount > 0 &&
        row(t('procurement.detail.shipping'), formatAmount(totals.shippingAmount))}
      {row(totalLabel ?? t('procurement.detail.total'), formatAmount(totals.total), true)}
      {gap !== null &&
        gap !== undefined &&
        row(t('procurement.bidding.col.gap'), gap > 0 ? `+${formatAmount(gap)}` : formatAmount(0))}
    </Stack>
  );
};

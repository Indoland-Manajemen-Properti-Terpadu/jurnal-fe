import { Group, Paper, Stack, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { Totals } from '@/module/purchases/domain/purchaseTotals';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';

interface Props {
  before: Totals;
  after: Totals;
  retentionAmount: number;
  advanceDeductionAmount: number;
}

export const BillPriceChangeBreakdown = ({
  before,
  after,
  retentionAmount,
  advanceDeductionAmount,
}: Readonly<Props>) => {
  const { t } = useTranslation('purchases');
  const difference = after.total - before.total;
  const payable = Math.max(
    0,
    Math.round((after.finalAmount - retentionAmount - advanceDeductionAmount) * 100) / 100
  );
  const rows: Array<[string, number]> = [
    [t('bills.priceChange.grossAmount'), after.subtotal],
    ...(after.discountAmount > 0
      ? [[t('bills.priceChange.discount'), -after.discountAmount] as [string, number]]
      : []),
    [t('bills.priceChange.taxBase'), after.subtotal - after.discountAmount],
    [t('bills.priceChange.tax'), after.taxAmount],
    ...(advanceDeductionAmount > 0
      ? [[t('bills.priceChange.advanceDeduction'), -advanceDeductionAmount] as [string, number]]
      : []),
    ...(retentionAmount > 0
      ? [[t('bills.priceChange.retention'), -retentionAmount] as [string, number]]
      : []),
    ...(after.withholdingAmount > 0
      ? [[t('bills.priceChange.withholding'), -after.withholdingAmount] as [string, number]]
      : []),
  ];

  return (
    <Paper
      w="100%"
      maw={520}
      ml="auto"
      withBorder
      radius="md"
      p="md"
      bg="var(--jurnal-color-surface-muted)"
    >
      <Stack gap={6}>
        <Text size="sm" fw={600} ta="right">
          {t('bills.priceChange.totalAfterPrice')}
        </Text>
        <Text size="xs" c="dimmed">
          {t('bills.priceChange.includesTax')}
        </Text>
        <Text
          fz={28}
          fw={700}
          c="primary.8"
          ta="right"
          style={{ fontVariantNumeric: 'tabular-nums' }}
        >
          {formatAmount(after.total, 2)}
        </Text>
        {rows.map(([label, amount]) => (
          <Group key={label} justify="space-between" gap="lg" wrap="nowrap">
            <Text size="sm" c="dimmed">
              {label}
            </Text>
            <Text size="sm" fw={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
              {amount < 0 ? '−' : ''}
              {formatAmount(Math.abs(amount), 2)}
            </Text>
          </Group>
        ))}
        <Group
          justify="space-between"
          gap="lg"
          wrap="nowrap"
          pt="xs"
          style={{ borderTop: '1px solid var(--jurnal-color-border-subtle)' }}
        >
          <Text size="sm" fw={700}>
            {t('bills.priceChange.payable')}
          </Text>
          <Text size="sm" fw={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
            {formatAmount(payable, 2)}
          </Text>
        </Group>
        <Text size="xs" c="dimmed">
          {t('bills.priceChange.estimateHint')}
        </Text>
      </Stack>
      <Group
        justify="space-between"
        wrap="wrap"
        gap="xs"
        mt="sm"
        pt="sm"
        style={{ borderTop: '1px solid var(--jurnal-color-border-subtle)' }}
      >
        <Text size="sm" c="dimmed" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {t('bills.priceChange.totalBeforePrice')} {formatAmount(before.total, 2)}
        </Text>
        <Text size="sm" fw={600} c="primary.8" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {difference > 0
            ? t('bills.priceChange.changeIncrease', { amount: formatAmount(difference, 2) })
            : difference < 0
              ? t('bills.priceChange.changeDecrease', {
                  amount: formatAmount(Math.abs(difference), 2),
                })
              : t('bills.priceChange.changeUnchanged')}
        </Text>
      </Group>
    </Paper>
  );
};

import { Divider, Group, Stack, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import { sumMinor, toMinor } from '@/lib/money/money';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';

interface SummaryBill {
  id: string;
  remainingAmount: number;
}

interface PaymentRequestSummaryProps {
  isAdvance: boolean;
  total: number;
  bills: SummaryBill[];
  amounts: Record<string, number | ''>;
}

export const PaymentRequestSummary = ({
  isAdvance,
  total,
  bills,
  amounts,
}: Readonly<PaymentRequestSummaryProps>) => {
  const { t } = useTranslation('purchases');
  const outstanding = sumMinor(bills.map((bill) => toMinor(bill.remainingAmount))) / 100;
  const remaining =
    sumMinor(
      bills.map((bill) => toMinor(Math.max(0, bill.remainingAmount - (amounts[bill.id] || 0))))
    ) / 100;

  return (
    <Stack gap="xs">
      {isAdvance ? (
        <Group justify="space-between" wrap="nowrap">
          <Text size="sm" c="dimmed">
            {t('paymentRequests.form.summaryAdvance')}
          </Text>
          <Text size="sm" fw={600}>
            {formatAmount(total)}
          </Text>
        </Group>
      ) : (
        <>
          <Group justify="space-between" wrap="nowrap">
            <Text size="sm" c="dimmed">
              {t('paymentRequests.form.summaryOutstanding', { count: bills.length })}
            </Text>
            <Text size="sm" fw={600}>
              {formatAmount(outstanding)}
            </Text>
          </Group>
          <Group justify="space-between" wrap="nowrap">
            <Text size="sm" c="dimmed">
              {t('paymentRequests.form.summaryAfter')}
            </Text>
            <Text size="sm" fw={600}>
              {formatAmount(remaining)}
            </Text>
          </Group>
        </>
      )}
      <Divider />
      <Group justify="space-between" wrap="nowrap">
        <Text size="sm" fw={700}>
          {t('paymentRequests.form.total')}
        </Text>
        <Text size="lg" fw={700} c="primary.8">
          {formatAmount(total)}
        </Text>
      </Group>
    </Stack>
  );
};

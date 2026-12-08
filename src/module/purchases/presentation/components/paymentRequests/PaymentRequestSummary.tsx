import { Divider, Group, Stack, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import { sumMinor, toMinor } from '@/lib/money/money';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';
import type {
  PaymentRequestFormValues,
  PaymentRequestFundingOption,
  PaymentRequestFundingTransfer,
} from '@/module/purchases/domain/paymentRequest';
import { usePaymentRequestFundingTransfers } from '@/module/purchases/presentation/components/paymentRequests/usePaymentRequestFundingTransfers';

interface SummaryBill {
  id: string;
  remainingAmount: number;
}

interface PaymentRequestSummaryProps {
  values: Pick<
    PaymentRequestFormValues,
    'kind' | 'amounts' | 'depositAccountId' | 'fundingTransferJournalIds'
  >;
  total: number;
  bills: SummaryBill[];
  fundingOptions?: PaymentRequestFundingOption[];
  existingTransfers?: PaymentRequestFundingTransfer[];
}

export const PaymentRequestSummary = ({
  values,
  total,
  bills,
  fundingOptions,
  existingTransfers,
}: Readonly<PaymentRequestSummaryProps>) => {
  const { t } = useTranslation('purchases');
  const { transfers, isLoading } = usePaymentRequestFundingTransfers(
    values.depositAccountId,
    existingTransfers
  );
  const linkedTransfers = values.fundingTransferJournalIds.map((id) =>
    transfers.find((transfer) => transfer.journalId === id)
  );
  const transferAmount = linkedTransfers.every(Boolean)
    ? sumMinor(linkedTransfers.map((transfer) => toMinor(transfer?.amount ?? 0))) / 100
    : null;
  const isAdvance = values.kind === 'DP';
  const funding = fundingOptions?.find((option) => option.account.id === values.depositAccountId);
  const outstanding = sumMinor(bills.map((bill) => toMinor(bill.remainingAmount))) / 100;
  const remaining =
    sumMinor(
      bills.map((bill) =>
        toMinor(Math.max(0, bill.remainingAmount - (values.amounts[bill.id] || 0)))
      )
    ) / 100;

  return (
    <Stack gap="xs">
      {fundingOptions ? (
        <>
          <Group justify="space-between" wrap="nowrap">
            <Text size="sm" fw={700} c="primary">
              {t('paymentRequests.form.totalForPayment')}
            </Text>
            <Text size="lg" fw={700} c="primary.8" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatAmount(total, 2)}
            </Text>
          </Group>
          <Divider />
          <Group justify="space-between" wrap="nowrap">
            <Text size="xs" c="dimmed">
              {t('paymentRequests.form.fundingAccount')}
            </Text>
            <Text size="xs" fw={600}>
              {funding?.account.name || t('paymentRequests.form.notSelected')}
            </Text>
          </Group>
          <Group justify="space-between" wrap="nowrap">
            <Text size="xs" c="dimmed">
              {t('paymentRequests.form.fundingBalance')}
            </Text>
            <Text size="xs" fw={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
              {funding === undefined
                ? t('paymentRequests.form.notAvailable')
                : formatAmount(funding.balance, 2)}
            </Text>
          </Group>
          {linkedTransfers.length > 0 && (
            <Group justify="space-between" wrap="nowrap">
              <Text size="xs" fw={700}>
                {t('paymentRequests.form.fundingTransferSummary')}
              </Text>
              <Text size="xs" fw={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
                {transferAmount === null
                  ? t(
                      isLoading
                        ? 'paymentRequests.form.fundingTransferAmountLoading'
                        : 'paymentRequests.form.fundingTransferAmountUnavailable'
                    )
                  : formatAmount(transferAmount, 2)}
              </Text>
            </Group>
          )}
        </>
      ) : (
        <>
          {isAdvance ? (
            <Group justify="space-between" wrap="nowrap">
              <Text size="sm" c="dimmed">
                {t('paymentRequests.form.summaryAdvance')}
              </Text>
              <Text size="sm" fw={600}>
                {formatAmount(total, 2)}
              </Text>
            </Group>
          ) : (
            <>
              <Group justify="space-between" wrap="nowrap">
                <Text size="sm" c="dimmed">
                  {t('paymentRequests.form.summaryOutstanding', { count: bills.length })}
                </Text>
                <Text size="sm" fw={600}>
                  {formatAmount(outstanding, 2)}
                </Text>
              </Group>
              <Group justify="space-between" wrap="nowrap">
                <Text size="sm" c="dimmed">
                  {t('paymentRequests.form.summaryAfter')}
                </Text>
                <Text size="sm" fw={600}>
                  {formatAmount(remaining, 2)}
                </Text>
              </Group>
            </>
          )}
          <Divider />
          <Group justify="space-between" wrap="nowrap">
            <Text size="sm" fw={700} c="primary">
              {t('paymentRequests.form.total')}
            </Text>
            <Text size="lg" fw={700} c="primary.8">
              {formatAmount(total, 2)}
            </Text>
          </Group>
        </>
      )}
    </Stack>
  );
};

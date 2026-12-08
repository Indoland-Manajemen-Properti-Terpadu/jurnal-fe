import { Alert, Button, Grid, Group, MultiSelect, Paper, Select, Stack, Text } from '@mantine/core';
import { IconArrowsExchange, IconInfoCircle } from '@tabler/icons-react';
import { Link, useLocation } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import {
  type PaymentRequestFundingOption,
  type PaymentRequestFundingTransfer,
} from '@/module/purchases/domain/paymentRequest';
import { usePaymentRequestFundingTransfers } from '@/module/purchases/presentation/components/paymentRequests/usePaymentRequestFundingTransfers';
import { withAccountPrefill } from '@/module/bank-cash';
import { DateField } from '@/module/purchases/presentation/components/requests/DateField';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';
import { routes } from '@/router/routes';

interface PaymentRequestFundingFieldsProps {
  amount: number;
  paymentSchedule: string;
  depositAccountId: string;
  fundingTransferJournalIds: string[];
  fundingOptions: {
    accounts: PaymentRequestFundingOption[];
    isLoading: boolean;
    isError: boolean;
  };
  existingTransfers?: PaymentRequestFundingTransfer[];
  onPaymentScheduleChange: (value: string) => void;
  onDepositAccountChange: (value: string) => void;
  onFundingTransferJournalIdsChange: (ids: string[]) => void;
}

/** The schedule and permitted bank account that fund this Payment Request. */
export const PaymentRequestFundingFields = ({
  amount,
  paymentSchedule,
  depositAccountId,
  fundingTransferJournalIds,
  fundingOptions,
  existingTransfers = [],
  onPaymentScheduleChange,
  onDepositAccountChange,
  onFundingTransferJournalIdsChange,
}: Readonly<PaymentRequestFundingFieldsProps>) => {
  const { t } = useTranslation('purchases');
  const location = useLocation();
  const { transfers, isLoading, isError } = usePaymentRequestFundingTransfers(
    depositAccountId,
    existingTransfers
  );
  const transferOptions = transfers.map((transfer) => ({
    value: transfer.journalId,
    label: `${transfer.transactionNumber} · ${formatAmount(transfer.amount)}`,
  }));
  const selectedFunding = fundingOptions.accounts.find(
    (option) => option.account.id === depositAccountId
  );
  const returnParams = new URLSearchParams(location.search);
  returnParams.set('fundingTransferReturn', 'true');
  const returnTo = `${location.pathname}?${returnParams.toString()}`;
  const transferPath = depositAccountId
    ? withAccountPrefill(routes.bankCash.addTransfer, 'toAccountId', depositAccountId, returnTo)
    : undefined;

  return (
    <Stack gap="md">
      <Grid gutter="md">
        <Grid.Col span={{ base: 12, sm: 6 }}>
          <DateField
            withAsterisk
            label={t('paymentRequests.form.paymentSchedule')}
            value={paymentSchedule}
            onChange={onPaymentScheduleChange}
          />
          <Text size="xs" c="dimmed" mt={4}>
            {t('paymentRequests.form.paymentScheduleHint')}
          </Text>
        </Grid.Col>
        <Grid.Col span={{ base: 12, sm: 6 }}>
          <Select
            radius="md"
            searchable
            withAsterisk
            label={t('paymentRequests.form.fundingAccount')}
            placeholder={t('paymentRequests.form.fundingAccountPlaceholder')}
            data={fundingOptions.accounts.map(({ account }) => ({
              value: account.id,
              label: `${account.accountNumber || '—'} · ${account.name}`,
            }))}
            value={depositAccountId || null}
            onChange={(id) => onDepositAccountChange(id ?? '')}
            disabled={fundingOptions.isLoading || amount <= 0}
            nothingFoundMessage={t('paymentRequests.form.noFundingAccounts')}
          />
          <Text size="xs" c="dimmed" mt={4}>
            {t('paymentRequests.form.fundingAccountHint')}
          </Text>
        </Grid.Col>
      </Grid>

      {fundingOptions.isLoading && amount > 0 && (
        <Text size="sm" c="dimmed" role="status">
          {t('paymentRequests.form.fundingLoading')}
        </Text>
      )}
      {fundingOptions.isError && amount > 0 && (
        <Alert color="red" variant="light" radius="md" icon={<IconInfoCircle size={16} />}>
          {t('paymentRequests.form.fundingLoadFailed')}
        </Alert>
      )}
      {selectedFunding && (
        <Stack gap="sm">
          <Paper withBorder radius="md" p="md" bg="gray.0">
            <Grid gutter="md">
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <Text size="xs" c="dimmed">
                  {t('paymentRequests.form.fundingBalance')}
                </Text>
                <Text fw={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {formatAmount(selectedFunding.balance, 2)}
                </Text>
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 6 }}>
                <Text size="xs" c="dimmed">
                  {t('paymentRequests.form.fundingNeeded')}
                </Text>
                <Text fw={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {formatAmount(selectedFunding.needed, 2)}
                </Text>
              </Grid.Col>
            </Grid>
            <Text size="xs" c="dimmed" mt="md">
              {t('paymentRequests.form.fundingLedgerHint', {
                balance: formatAmount(selectedFunding.balance, 2),
              })}
            </Text>
          </Paper>
          {!selectedFunding.sufficient && (
            <Alert
              color="yellow"
              variant="light"
              radius="md"
              icon={<IconInfoCircle size={16} />}
              title={t('paymentRequests.form.fundingShortageTitle')}
            >
              <Text size="sm">
                {t('paymentRequests.form.fundingShortageMessage', {
                  amount: formatAmount(selectedFunding.shortage, 2),
                  account: selectedFunding.account.name,
                })}
              </Text>
              {transferPath && (
                <Group mt="sm">
                  <Button
                    component={Link}
                    to={transferPath}
                    size="xs"
                    variant="default"
                    leftSection={<IconArrowsExchange size={15} />}
                  >
                    {t('paymentRequests.form.recordTransfer')}
                  </Button>
                </Group>
              )}
            </Alert>
          )}
        </Stack>
      )}

      {depositAccountId && (
        <MultiSelect
          radius="md"
          searchable
          clearable
          label={t('paymentRequests.form.fundingTransfers')}
          description={t('paymentRequests.form.fundingTransfersHint')}
          placeholder={t('paymentRequests.form.fundingTransfersPlaceholder')}
          data={transferOptions}
          value={fundingTransferJournalIds}
          onChange={onFundingTransferJournalIdsChange}
          nothingFoundMessage={
            isLoading
              ? t('paymentRequests.form.fundingTransfersLoading')
              : t('paymentRequests.form.noFundingTransfers')
          }
          disabled={isError}
        />
      )}
    </Stack>
  );
};

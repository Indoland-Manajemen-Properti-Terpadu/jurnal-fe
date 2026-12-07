import { Alert, Button, Grid, MultiSelect, Select, Stack, Text } from '@mantine/core';
import { IconArrowsExchange, IconInfoCircle } from '@tabler/icons-react';
import { Link, useLocation } from 'react-router-dom';
import { useMemo } from 'react';
import { useTranslation } from '@/i18n';
import { useJournalHistory, emptyHistoryFilters } from '@/module/journal-entries';
import {
  eligiblePaymentRequestFundingTransfers,
  type PaymentRequestFundingOption,
  type PaymentRequestFundingTransfer,
} from '@/module/purchases/domain/paymentRequest';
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
  const filters = useMemo(
    () => ({
      ...emptyHistoryFilters(),
      limit: 100,
      status: ['ACTIVE'] as ['ACTIVE'],
      type: 'TRANSFER_MONEY' as const,
    }),
    []
  );
  const journals = useJournalHistory(filters, Boolean(depositAccountId));
  const eligibleTransfers = useMemo(
    () => eligiblePaymentRequestFundingTransfers(journals.data?.entries ?? [], depositAccountId),
    [depositAccountId, journals.data?.entries]
  );
  const transferOptions = [
    ...existingTransfers.map((transfer) => ({
      value: transfer.journalId,
      label: `${transfer.transactionNumber} · ${formatAmount(transfer.amount)}`,
    })),
    ...eligibleTransfers
      .filter(
        (transfer) => !existingTransfers.some((item) => item.journalId === transfer.journalId)
      )
      .map((transfer) => ({
        value: transfer.journalId,
        label: `${transfer.transactionNumber} · ${formatAmount(transfer.amount)}`,
      })),
  ];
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
        <Alert
          color={selectedFunding.sufficient ? 'teal' : 'orange'}
          variant="light"
          radius="md"
          icon={<IconInfoCircle size={16} />}
          title={
            selectedFunding.sufficient
              ? t('paymentRequests.form.fundingSufficient')
              : t('paymentRequests.form.fundingShortageTitle')
          }
        >
          <Text size="sm">
            {t('paymentRequests.form.fundingBalance')}: {formatAmount(selectedFunding.balance)}
          </Text>
          <Text size="sm">
            {t('paymentRequests.form.fundingNeeded')}: {formatAmount(selectedFunding.needed)}
          </Text>
          {!selectedFunding.sufficient && (
            <>
              <Text size="sm" fw={600}>
                {t('paymentRequests.form.fundingShortage')}:{' '}
                {formatAmount(selectedFunding.shortage)}
              </Text>
              {transferPath && (
                <Button
                  component={Link}
                  to={transferPath}
                  mt="sm"
                  size="xs"
                  variant="light"
                  leftSection={<IconArrowsExchange size={15} />}
                >
                  {t('paymentRequests.form.recordTransfer')}
                </Button>
              )}
            </>
          )}
        </Alert>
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
            journals.isLoading
              ? t('paymentRequests.form.fundingTransfersLoading')
              : t('paymentRequests.form.noFundingTransfers')
          }
          disabled={journals.isError}
        />
      )}
    </Stack>
  );
};

import {
  ActionIcon,
  Box,
  Divider,
  Group,
  Skeleton,
  Stack,
  Table,
  Text,
  Tooltip,
} from '@mantine/core';
import { IconCalculator, IconCoins, IconEye } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { useJournalEntryDetail } from '@/module/journal-entries';
import { fromMinor, sumMinor, toMinor } from '@/lib/money/money';
import {
  paymentRequestDetailAmountsVisible,
  type PaymentRequest,
} from '@/module/purchases/domain/paymentRequest';
import type { PaymentRequestFundingTransfer } from '@/module/purchases/domain/paymentRequestFunding';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import { formatAmount, formatDay } from '@/module/purchases/presentation/components/shared/format';
import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';
import { routes } from '@/router/routes';

const timestamp = (value: string | Date | null | undefined): string | null =>
  value instanceof Date ? value.toISOString() : (value ?? null);

const isDateOnlyTimestamp = (value: string): boolean =>
  !value.includes('T') || /T00:00(?::00(?:\.0+)?)?(?:Z|\+00:00)$/.test(value);

const formatTransferDateTime = (
  transactionDate: string | null,
  createdAt: string | null,
  language: string
): string => {
  const dateValue = transactionDate ?? createdAt;
  if (!dateValue) return '—';

  const day = formatDay(dateValue.slice(0, 10), language);
  const timeValue =
    transactionDate && !isDateOnlyTimestamp(transactionDate) ? transactionDate : createdAt;
  if (!timeValue) return day;

  const parsed = new Date(timeValue);
  if (Number.isNaN(parsed.getTime())) return day;
  const time = new Intl.DateTimeFormat(language === 'id' ? 'id-ID' : 'en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone: 'Asia/Jakarta',
  }).format(parsed);
  return `${day}, ${time}`;
};

const accountName = (account?: { name?: string; accountNumber?: string }) =>
  account?.name || account?.accountNumber || '';

const accountNumber = (account?: { name?: string; accountNumber?: string }) =>
  account?.name && account.accountNumber ? account.accountNumber : '';

const AccountCell = ({
  account,
  loading,
}: Readonly<{
  account?: { name?: string; accountNumber?: string };
  loading: boolean;
}>) => {
  const { t } = useTranslation('purchases');
  if (loading && !account) return <Skeleton height={14} width="8rem" />;
  return (
    <>
      <Text size="sm" fw={600}>
        {accountName(account) || t('paymentRequests.detail.fundingTransferAccountMissing')}
      </Text>
      {accountNumber(account) && (
        <Text size="xs" c="dimmed">
          {accountNumber(account)}
        </Text>
      )}
    </>
  );
};

const PaymentRequestFundingTransferRow = ({
  transfer,
  index,
}: Readonly<{ transfer: PaymentRequestFundingTransfer; index: number }>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const { journalEntry, isLoading } = useJournalEntryDetail(transfer.journalId);
  const lines = journalEntry?.transactionDetail ?? [];
  const sourceAccount = lines.find((line) => Number(line.credit ?? 0) > 0)?.account;
  const targetAccount = lines.find((line) => Number(line.debit ?? 0) > 0)?.account;
  const transactionDate = timestamp(journalEntry?.transactionDate) ?? transfer.transactionDate;
  const createdAt = transfer.createdAt ?? timestamp(journalEntry?.createdAt);
  const viewLabel = t('paymentRequests.detail.fundingTransferViewJournal');

  return (
    <Table.Tr data-testid={`funding-transfer-row-${index}`}>
      <Table.Td>
        <AccountCell account={sourceAccount} loading={isLoading} />
      </Table.Td>
      <Table.Td>
        <AccountCell account={targetAccount} loading={isLoading} />
      </Table.Td>
      <Table.Td>
        <Text size="sm">{formatTransferDateTime(transactionDate, createdAt, currentLanguage)}</Text>
      </Table.Td>
      <Table.Td ta="right">
        <Text size="sm" fw={700} style={{ whiteSpace: 'nowrap' }}>
          {formatAmount(transfer.amount)}
        </Text>
      </Table.Td>
      <Table.Td ta="center">
        <Tooltip label={viewLabel}>
          <ActionIcon
            component={Link}
            to={routes.journalEntries.detail.replace(':idTransaction', transfer.journalId)}
            variant="subtle"
            color="primary"
            size="sm"
            radius="md"
            aria-label={viewLabel}
          >
            <IconEye size={16} />
          </ActionIcon>
        </Tooltip>
      </Table.Td>
    </Table.Tr>
  );
};

const invoiceAmountMinor = (amounts: number[]): number => sumMinor(amounts.map(toMinor));

const formatMinorAmount = (amountMinor: number): string =>
  formatAmount(Number(fromMinor(amountMinor)));

/** The requested amount and the current position of its related invoices. */
export const PaymentRequestSummaryCard = ({ doc }: Readonly<{ doc: PaymentRequest }>) => {
  const { t } = useTranslation('purchases');
  const showAmounts = paymentRequestDetailAmountsVisible(doc.status, doc.approval);
  const invoiceCount = doc.items.length;
  const vendorCount =
    doc.vendorTotals.length ||
    new Set(doc.items.map((item) => item.vendorId).filter(Boolean)).size ||
    Number(Boolean(doc.vendor));
  const selectedInvoiceValue = invoiceAmountMinor(doc.items.map((item) => item.bill.finalAmount));
  const outstandingAmount = invoiceAmountMinor(doc.items.map((item) => item.bill.remainingAmount));
  const alreadyPaidAmount = selectedInvoiceValue - outstandingAmount;
  const invoiceMetrics = [
    {
      label: t('paymentRequests.detail.summaryInvoiceValue'),
      valueMinor: selectedInvoiceValue,
    },
    {
      label: t('paymentRequests.detail.summaryAlreadyPaid'),
      valueMinor: alreadyPaidAmount,
    },
    {
      label: t('paymentRequests.detail.summaryOutstanding'),
      valueMinor: outstandingAmount,
    },
  ];
  const billCountLabel = t(
    invoiceCount === 1
      ? 'paymentRequests.detail.summaryBillCountOne'
      : 'paymentRequests.detail.summaryBillCountOther',
    { count: invoiceCount }
  );
  const vendorCountLabel = t(
    vendorCount === 1
      ? 'paymentRequests.detail.summaryVendorCountOne'
      : 'paymentRequests.detail.summaryVendorCountOther',
    { count: vendorCount }
  );

  return (
    <SectionCard
      icon={IconCalculator}
      label
      flush
      title={t('paymentRequests.detail.summaryTitle')}
      subtitle={t('paymentRequests.detail.summarySubtitle')}
    >
      <Stack gap={0}>
        <Box p="lg">
          <Stack gap={4}>
            <Text size="xs" c="dimmed">
              {t(
                doc.status === 'PAID'
                  ? 'paymentRequests.detail.summaryAmountPaid'
                  : 'paymentRequests.detail.summaryAmountRequested'
              )}
            </Text>
            <Text size="xl" fw={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
              {showAmounts ? formatAmount(doc.amount) : '—'}
            </Text>
            {invoiceCount > 0 && (
              <Text size="xs" c="dimmed">
                {billCountLabel} · {vendorCountLabel}
              </Text>
            )}
          </Stack>
        </Box>
        {doc.kind !== 'SALE_RETURN_REFUND' && <Divider />}
        {doc.kind !== 'SALE_RETURN_REFUND' && (
          <Stack p="lg" gap="sm">
            <Text size="sm" fw={700}>
              {t('paymentRequests.detail.summaryInvoicePosition')}
            </Text>
            {invoiceCount === 0 ? (
              <Text size="sm" c="dimmed">
                {t('paymentRequests.detail.summaryNoInvoices')}
              </Text>
            ) : (
              <Stack gap="xs">
                {invoiceMetrics.map((metric) => (
                  <Group key={metric.label} justify="space-between" wrap="wrap" gap="xs">
                    <Text size="xs" c="dimmed">
                      {metric.label}
                    </Text>
                    <Text
                      size="sm"
                      fw={600}
                      ta="right"
                      style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
                    >
                      {showAmounts ? formatMinorAmount(metric.valueMinor) : '—'}
                    </Text>
                  </Group>
                ))}
              </Stack>
            )}
          </Stack>
        )}
      </Stack>
    </SectionCard>
  );
};

/** Active or historical transfers linked to the request's funding account. */
export const PaymentRequestFundingTransfersCard = ({ doc }: Readonly<{ doc: PaymentRequest }>) => {
  const { t } = useTranslation('purchases');

  if (doc.fundingTransferRefs.length === 0) return null;
  return (
    <SectionCard
      icon={IconCoins}
      flush
      title={t('paymentRequests.detail.fundingTransfersTitle')}
      subtitle={t('paymentRequests.detail.fundingTransfersSubtitle')}
    >
      <Table.ScrollContainer type="native" minWidth={840}>
        <Table className={tableClasses.table} verticalSpacing="sm" horizontalSpacing="lg">
          <Table.Thead bg="var(--jurnal-color-table-header)">
            <Table.Tr>
              {[
                ['from', t('paymentRequests.detail.fundingTransferFrom')],
                ['to', t('paymentRequests.detail.fundingTransferTo')],
                ['date', t('paymentRequests.detail.fundingTransferDate')],
                ['amount', t('paymentRequests.detail.fundingTransferAmount')],
              ].map(([key, label]) => (
                <Table.Th key={key} ta={key === 'amount' ? 'right' : undefined}>
                  <Text size="xs" fw={700} c="dark.7" tt="uppercase">
                    {label}
                  </Text>
                </Table.Th>
              ))}
              <Table.Th w={52} />
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {doc.fundingTransferRefs.map((transfer, index) => (
              <PaymentRequestFundingTransferRow
                key={transfer.journalId}
                transfer={transfer}
                index={index}
              />
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </SectionCard>
  );
};

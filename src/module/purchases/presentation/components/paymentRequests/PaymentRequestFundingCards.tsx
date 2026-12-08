import { Anchor, Group, Stack, Text } from '@mantine/core';
import { IconCalculator, IconCoins } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import {
  paymentRequestDetailAmountsVisible,
  type PaymentRequest,
} from '@/module/purchases/domain/paymentRequest';
import { SummaryRows } from '@/module/purchases/presentation/components/shared/SummaryRows';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import { formatAmount, formatDay } from '@/module/purchases/presentation/components/shared/format';
import { routes } from '@/router/routes';

/** The money asked for, and the status it stands in. */
export const PaymentRequestSummaryCard = ({
  doc,
  vendorBankLabel,
}: Readonly<{ doc: PaymentRequest; vendorBankLabel?: string }>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const showAmounts = paymentRequestDetailAmountsVisible(doc.status, doc.approval);
  return (
    <SectionCard
      icon={IconCalculator}
      label
      flush
      title={t('paymentRequests.detail.summaryTitle')}
      subtitle={t('paymentRequests.detail.summarySubtitle')}
    >
      <SummaryRows
        equalColumns
        rows={[
          {
            label: t('paymentRequests.detail.kind'),
            value:
              currentLanguage === 'id' && doc.kindLabel
                ? doc.kindLabel
                : t(`paymentRequests.kinds.${doc.kind}`),
          },
          {
            label: t('common.status'),
            value:
              currentLanguage === 'id' && doc.statusLabel
                ? doc.statusLabel
                : doc.status === 'APPROVED' || doc.status === 'PROCESSED'
                  ? t(`paymentRequests.statusLabels.${doc.status}`)
                  : t(`status.${doc.status}`),
          },
          ...(!doc.isMultiVendor
            ? [{ label: t('paymentRequests.detail.targetBank'), value: vendorBankLabel ?? '—' }]
            : []),
          {
            label: t('paymentRequests.detail.fundingAccount'),
            value: doc.funding?.account
              ? `${doc.funding.account.accountNumber || '—'} · ${doc.funding.account.name}`
              : '—',
          },
          {
            label: t('paymentRequests.detail.paymentSchedule'),
            value: doc.paymentSchedule ? formatDay(doc.paymentSchedule, currentLanguage) : '—',
          },
          ...(showAmounts && doc.funding
            ? [
                {
                  label: t('paymentRequests.detail.fundingBalance'),
                  value: formatAmount(doc.funding.balance),
                },
                {
                  label: t('paymentRequests.detail.fundingNeeded'),
                  value: formatAmount(doc.funding.needed),
                },
                ...(!doc.funding.sufficient
                  ? [
                      {
                        label: t('paymentRequests.detail.fundingShortage'),
                        value: formatAmount(doc.funding.shortage),
                        tone: 'danger' as const,
                      },
                    ]
                  : []),
              ]
            : []),
          ...(showAmounts && doc.advanceAppliedAmount > 0
            ? [
                {
                  label: t('paymentRequests.detail.advanceAppliedLabel'),
                  value: formatAmount(doc.advanceAppliedAmount),
                  tone: 'success' as const,
                },
              ]
            : []),
        ]}
        total={{
          label:
            doc.status === 'PAID'
              ? t('paymentRequests.detail.paidTotal')
              : t('paymentRequests.detail.requested'),
          value: showAmounts ? formatAmount(doc.amount) : '—',
          ...(doc.status === 'PAID' ? { tone: 'success' as const } : {}),
        }}
      />
    </SectionCard>
  );
};

/** Active or historical transfers linked to the request's funding account. */
export const PaymentRequestFundingTransfersCard = ({ doc }: Readonly<{ doc: PaymentRequest }>) => {
  const { t, currentLanguage } = useTranslation('purchases');

  if (doc.fundingTransferRefs.length === 0) return null;
  return (
    <SectionCard
      icon={IconCoins}
      flush
      title={t('paymentRequests.detail.fundingTransfersTitle')}
      subtitle={t('paymentRequests.detail.fundingTransfersSubtitle')}
    >
      <Stack gap="xs">
        {doc.fundingTransferRefs.map((transfer) => (
          <Group key={transfer.journalId} justify="space-between" wrap="wrap" gap="xs">
            <Anchor
              component={Link}
              to={routes.journalEntries.detail.replace(':idTransaction', transfer.journalId)}
              fw={600}
            >
              {transfer.transactionNumber || transfer.journalId}
            </Anchor>
            <Text size="sm" c="dimmed">
              {transfer.transactionDate
                ? formatDay(transfer.transactionDate, currentLanguage)
                : '—'}
              {' · '}
              {t('paymentRequests.detail.fundingTransferStatus')}:{' '}
              {transfer.status
                ? transfer.status === 'ACTIVE'
                  ? t('paymentRequests.detail.fundingTransferActive')
                  : transfer.status === 'VOID'
                    ? t('paymentRequests.detail.fundingTransferVoided')
                    : transfer.status
                : '—'}
            </Text>
            <Text size="sm" fw={600}>
              {formatAmount(transfer.amount)}
            </Text>
          </Group>
        ))}
      </Stack>
    </SectionCard>
  );
};

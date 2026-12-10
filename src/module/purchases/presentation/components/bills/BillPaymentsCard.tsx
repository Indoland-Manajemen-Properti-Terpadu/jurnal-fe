import { Anchor, Box, Table, Text } from '@mantine/core';
import { IconWallet } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import {
  paymentRequestDetailAmountsVisible,
  type PaymentRequest,
} from '@/module/purchases/domain/paymentRequest';
import type { DocumentRef } from '@/module/purchases/domain/purchaseDocuments';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import { StatusBadge } from '@/module/purchases/presentation/components/shared/StatusBadge';
import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';
import { usePaymentRequest } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { routes } from '@/router/routes';
import type { PurchaseStatus } from '@/module/purchases/domain/purchaseStatus';

interface BillPaymentsCardProps {
  billId: string;
  paymentRequests: DocumentRef[];
  canReadPaymentRequests: boolean;
}

const amountForBill = (request: PaymentRequest, billId: string): number | null => {
  const items = request.items.filter((item) => item.bill.id === billId);
  return items.length > 0 ? items.reduce((total, item) => total + item.amount, 0) : null;
};

const PaymentRequestRow = ({
  billId,
  requestRef,
  canReadPaymentRequests,
}: Readonly<{
  billId: string;
  requestRef: DocumentRef;
  canReadPaymentRequests: boolean;
}>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const request = usePaymentRequest(canReadPaymentRequests ? requestRef.id : undefined).data;
  const showAmount =
    request && paymentRequestDetailAmountsVisible(request.status, request.approval);
  const amount = showAmount ? amountForBill(request, billId) : null;
  const kindLabel = request
    ? currentLanguage === 'id'
      ? request.kindLabel || t(`paymentRequests.kinds.${request.kind}`)
      : t(`paymentRequests.kinds.${request.kind}`)
    : '—';
  const statusLabel =
    request?.status === 'APPROVED' || request?.status === 'PROCESSED'
      ? t(`paymentRequests.statusLabels.${request.status}`)
      : request?.statusLabel;
  const route = routes.purchases.paymentRequestDetail.replace(':id', requestRef.id);

  return (
    <Table.Tr>
      <Table.Td>
        {canReadPaymentRequests ? (
          <Anchor component={Link} to={route} size="sm" fw={700}>
            {requestRef.number}
          </Anchor>
        ) : (
          <Text size="sm" fw={700}>
            {requestRef.number}
          </Text>
        )}
      </Table.Td>
      <Table.Td>
        <Text size="sm">{kindLabel || '—'}</Text>
      </Table.Td>
      <Table.Td>
        <StatusBadge
          status={(request?.status ?? requestRef.status) as PurchaseStatus}
          label={statusLabel}
          englishLabel={
            request?.status === 'APPROVED' || request?.status === 'PROCESSED'
              ? t(`paymentRequests.statusLabels.${request.status}`)
              : undefined
          }
        />
      </Table.Td>
      <Table.Td ta="right">
        {amount === null ? (
          <Text size="sm" c="dimmed">
            —
          </Text>
        ) : (
          <Text size="sm" fw={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
            {formatAmount(amount)}
          </Text>
        )}
      </Table.Td>
    </Table.Tr>
  );
};

/** Payment Requests that include this bill, with the amount allocated to this bill. */
export const BillPaymentsCard = ({
  billId,
  paymentRequests,
  canReadPaymentRequests,
}: Readonly<BillPaymentsCardProps>) => {
  const { t } = useTranslation('purchases');

  return (
    <SectionCard
      icon={IconWallet}
      flush
      title={t('bills.detail.paymentsTitle')}
      subtitle={t('bills.detail.paymentsSubtitle')}
      count={t('bills.detail.docsCount', { count: paymentRequests.length })}
    >
      {paymentRequests.length === 0 ? (
        <Box px="lg" py="md">
          <Text size="sm" c="dimmed">
            {t('bills.detail.paymentsEmpty')}
          </Text>
        </Box>
      ) : (
        <Table.ScrollContainer type="native" minWidth={600}>
          <Table className={tableClasses.table} verticalSpacing="sm" horizontalSpacing="lg">
            <Table.Thead bg="var(--jurnal-color-table-header)">
              <Table.Tr>
                {[
                  { key: 'number', label: t('bills.detail.relatedCol.number') },
                  { key: 'kind', label: t('paymentRequests.detail.kind') },
                  { key: 'status', label: t('paymentRequests.detail.voucherCol.status') },
                  { key: 'amount', label: t('paymentRequests.detail.voucherCol.amount') },
                ].map((column) => (
                  <Table.Th key={column.key} ta={column.key === 'amount' ? 'right' : undefined}>
                    <Text size="xs" fw={700} c="dark.7" tt="uppercase">
                      {column.label}
                    </Text>
                  </Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {paymentRequests.map((request) => (
                <PaymentRequestRow
                  key={request.id}
                  billId={billId}
                  requestRef={request}
                  canReadPaymentRequests={canReadPaymentRequests}
                />
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}
    </SectionCard>
  );
};

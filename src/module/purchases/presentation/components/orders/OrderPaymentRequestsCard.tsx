import { Anchor, Box, Table, Text } from '@mantine/core';
import { IconWallet } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { paymentRequestDetailAmountsVisible } from '@/module/purchases/domain/paymentRequest';
import type { DocumentRef } from '@/module/purchases/domain/purchaseDocuments';
import type { PurchaseStatus } from '@/module/purchases/domain/purchaseStatus';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import { StatusBadge } from '@/module/purchases/presentation/components/shared/StatusBadge';
import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';
import { usePaymentRequest } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { routes } from '@/router/routes';

const PaymentRequestRow = ({
  reference,
  canRead,
}: Readonly<{ reference: DocumentRef; canRead: boolean }>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const request = usePaymentRequest(canRead ? reference.id : undefined).data;
  const kind = request
    ? currentLanguage === 'id'
      ? request.kindLabel || t(`paymentRequests.kinds.${request.kind}`)
      : t(`paymentRequests.kinds.${request.kind}`)
    : '—';
  const statusLabel =
    request?.status === 'APPROVED' || request?.status === 'PROCESSED'
      ? t(`paymentRequests.statusLabels.${request.status}`)
      : request?.statusLabel;
  const showAmount =
    request && paymentRequestDetailAmountsVisible(request.status, request.approval);

  return (
    <Table.Tr>
      <Table.Td>
        {canRead ? (
          <Anchor
            component={Link}
            to={routes.purchases.paymentRequestDetail.replace(':id', reference.id)}
            size="sm"
            fw={700}
          >
            {reference.number}
          </Anchor>
        ) : (
          <Text size="sm" fw={700}>
            {reference.number}
          </Text>
        )}
      </Table.Td>
      <Table.Td>
        <Text size="sm">{kind}</Text>
      </Table.Td>
      <Table.Td>
        <StatusBadge
          status={(request?.status ?? reference.status) as PurchaseStatus}
          label={statusLabel}
        />
      </Table.Td>
      <Table.Td ta="right">
        <Text size="sm" fw={showAmount ? 600 : undefined} c={showAmount ? undefined : 'dimmed'}>
          {showAmount ? formatAmount(request.amount) : '—'}
        </Text>
      </Table.Td>
    </Table.Tr>
  );
};

export const OrderPaymentRequestsCard = ({
  references,
  canRead,
}: Readonly<{ references: DocumentRef[]; canRead: boolean }>) => {
  const { t } = useTranslation('purchases');
  return (
    <SectionCard
      icon={IconWallet}
      flush
      title={t('orders.detail.requestsTitle')}
      subtitle={t('orders.detail.requestsSubtitle')}
      count={t('bills.detail.docsCount', { count: references.length })}
    >
      {references.length === 0 ? (
        <Box px="lg" py="md">
          <Text size="sm" c="dimmed">
            {t('orders.detail.requestsEmpty')}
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
              {references.map((reference) => (
                <PaymentRequestRow key={reference.id} reference={reference} canRead={canRead} />
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}
    </SectionCard>
  );
};

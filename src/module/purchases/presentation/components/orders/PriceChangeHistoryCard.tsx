import { Stack, Table, Text } from '@mantine/core';
import { IconHistory } from '@tabler/icons-react';
import type { PriceChangeRequest } from '@/module/purchases/domain/purchasePriceChanges';
import type { PurchaseStatus } from '@/module/purchases/domain/purchaseStatus';
import { useTranslation } from '@/i18n';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import { StatusBadge } from '@/module/purchases/presentation/components/shared/StatusBadge';
import {
  formatAmount,
  formatDay,
  formatQuantity,
} from '@/module/purchases/presentation/components/shared/format';
import { dateFormatV1 } from '@/utils/formatDate';

export const PriceChangeHistoryCard = ({
  history,
  activeRequestId,
}: Readonly<{ history: PriceChangeRequest[]; activeRequestId?: string }>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const visibleHistory = history.filter((request) => request.id !== activeRequestId);
  if (visibleHistory.length === 0) return null;

  return (
    <SectionCard
      icon={IconHistory}
      title={t('orders.detail.priceChangeHistoryTitle')}
      subtitle={t('orders.detail.priceChangeHistorySubtitle')}
      count={t('bills.detail.docsCount', { count: visibleHistory.length })}
    >
      {visibleHistory.map((request) => (
        <Stack key={request.id} gap="sm">
          <Stack gap={4}>
            <StatusBadge status={request.status as PurchaseStatus} />
            {(request.submittedAt ?? request.createdAt) && (
              <Text size="xs" c="dimmed">
                {formatDay(
                  (request.submittedAt ?? request.createdAt)?.slice(0, 10),
                  currentLanguage
                )}
              </Text>
            )}
            {request.reason && <Text size="sm">{request.reason}</Text>}
            {request.status === 'REJECTED' && request.rejectionReason && (
              <Stack gap={2}>
                <Text size="xs" fw={600}>
                  {t('orders.detail.priceChangeRejectionReason')}
                </Text>
                <Text size="sm">{request.rejectionReason}</Text>
              </Stack>
            )}
            {request.status === 'REJECTED' && request.rejectedAt && (
              <Stack gap={2}>
                <Text size="xs" fw={600}>
                  {t('orders.detail.priceChangeRejectedAt')}
                </Text>
                <Text size="xs" c="dimmed">
                  {dateFormatV1(request.rejectedAt, 'D MMM YYYY, HH:mm')}
                </Text>
              </Stack>
            )}
            {(request.vendorInvoiceNumber || request.vendorInvoiceTotal !== null) && (
              <Text size="sm" c="dimmed">
                {t('orders.detail.priceChangeInvoice', {
                  number: request.vendorInvoiceNumber || '—',
                  total:
                    request.vendorInvoiceTotal === null
                      ? '—'
                      : formatAmount(request.vendorInvoiceTotal),
                })}
              </Text>
            )}
          </Stack>
          <Table.ScrollContainer minWidth={760} type="native">
            <Table verticalSpacing="xs">
              <Table.Thead bg="var(--jurnal-color-table-header)">
                <Table.Tr>
                  <Table.Th>{t('bills.priceChange.item')}</Table.Th>
                  <Table.Th ta="right">{t('bills.priceChange.oldPrice')}</Table.Th>
                  <Table.Th ta="right">{t('bills.priceChange.newPrice')}</Table.Th>
                  <Table.Th ta="right">{t('orders.detail.priceChangeUnitDelta')}</Table.Th>
                  <Table.Th ta="right">{t('orders.detail.priceChangeUnbilledQty')}</Table.Th>
                  <Table.Th ta="right">{t('orders.detail.priceChangeImpact')}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {request.items.map((item) => (
                  <Table.Tr key={item.purchaseOrderItemId}>
                    <Table.Td>{item.description || item.purchaseOrderItemId}</Table.Td>
                    <Table.Td ta="right">{formatAmount(item.oldUnitPrice)}</Table.Td>
                    <Table.Td ta="right" fw={600}>
                      {formatAmount(item.newUnitPrice)}
                    </Table.Td>
                    <Table.Td ta="right">
                      {item.unitPriceDelta === null || item.unitPriceDelta === undefined
                        ? '—'
                        : formatAmount(item.unitPriceDelta)}
                    </Table.Td>
                    <Table.Td ta="right">
                      {item.unbilledQty === null || item.unbilledQty === undefined
                        ? '—'
                        : formatQuantity(item.unbilledQty)}
                    </Table.Td>
                    <Table.Td ta="right">
                      {item.unbilledAmountImpact === null || item.unbilledAmountImpact === undefined
                        ? '—'
                        : formatAmount(item.unbilledAmountImpact)}
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
          {request.entries.length > 0 && (
            <Stack gap={4}>
              {request.entries.map((entry, index) => (
                <Stack key={`${entry.level}-${entry.at}-${index}`} gap={2}>
                  <Text size="xs" fw={600}>
                    {t('orders.detail.priceChangeApprovalApproved')}
                    {entry.roleName && ` · ${entry.roleName}`}
                  </Text>
                  <Text size="xs" c="dimmed">
                    {dateFormatV1(entry.at, 'D MMM YYYY, HH:mm')}
                  </Text>
                  {entry.note && (
                    <Text size="xs" c="dimmed">
                      {entry.note}
                    </Text>
                  )}
                </Stack>
              ))}
            </Stack>
          )}
        </Stack>
      ))}
    </SectionCard>
  );
};

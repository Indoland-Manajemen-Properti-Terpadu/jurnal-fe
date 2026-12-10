import { Box, Group, Stack, Table, Text } from '@mantine/core';
import { IconHistory } from '@tabler/icons-react';
import type { PriceChangeRequest } from '@/module/purchases/domain/purchasePriceChanges';
import { useTranslation } from '@/i18n';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';
import {
  formatAmount,
  formatDay,
  formatQuantity,
} from '@/module/purchases/presentation/components/shared/format';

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
      flush
      title={t('orders.detail.priceChangeHistoryTitle')}
      subtitle={t('orders.detail.priceChangeHistorySubtitle')}
      count={t('bills.detail.docsCount', { count: visibleHistory.length })}
    >
      {visibleHistory.map((request, index) => (
        <Box
          key={request.id}
          style={
            index > 0 ? { borderTop: '1px solid var(--jurnal-color-border-subtle)' } : undefined
          }
        >
          <Stack gap="xs" px="lg" py="md">
            <Group justify="space-between" gap="sm" wrap="wrap">
              <Text size="sm" fw={700}>
                {request.reason || t('orders.detail.priceChangeStage')}
              </Text>
              {(request.submittedAt ?? request.createdAt) && (
                <Text size="xs" c="dimmed">
                  {formatDay(
                    (request.submittedAt ?? request.createdAt)?.slice(0, 10),
                    currentLanguage
                  )}
                </Text>
              )}
            </Group>
            {(request.vendorInvoiceNumber || request.vendorInvoiceTotal !== null) && (
              <Text size="xs" c="dimmed">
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
          <Table.ScrollContainer minWidth={840} type="native">
            <Table className={tableClasses.table} verticalSpacing="sm" horizontalSpacing="lg">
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
        </Box>
      ))}
    </SectionCard>
  );
};

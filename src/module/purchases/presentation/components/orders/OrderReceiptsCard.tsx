import { Anchor, Box, Table, Text } from '@mantine/core';
import { IconTruckDelivery } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import type { DocumentRef, GoodsReceipt } from '@/module/purchases/domain/purchaseDocuments';
import type { PurchaseStatus } from '@/module/purchases/domain/purchaseStatus';
import { formatDay } from '@/module/purchases/presentation/components/shared/format';
import { receiptQuantities } from '@/module/purchases/domain/receiptQuantities';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import { StatusBadge } from '@/module/purchases/presentation/components/shared/StatusBadge';
import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';
import { routes } from '@/router/routes';

export const OrderReceiptsCard = ({
  receipts,
  refs,
}: Readonly<{ receipts: GoodsReceipt[]; refs: DocumentRef[] }>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const knownIds = new Set(receipts.map((receipt) => receipt.id));
  const pendingRefs = refs.filter((ref) => !knownIds.has(ref.id));
  const count = receipts.length + pendingRefs.length;

  return (
    <SectionCard
      icon={IconTruckDelivery}
      flush
      title={t('orders.detail.receiptsTitle')}
      subtitle={t('orders.detail.receiptsSubtitle')}
      count={t('bills.detail.docsCount', { count })}
    >
      {count === 0 ? (
        <Box px="lg" py="md">
          <Text size="sm" c="dimmed">
            {t('orders.detail.receiptsEmpty')}
          </Text>
        </Box>
      ) : (
        <Table.ScrollContainer type="native" minWidth={680}>
          <Table className={tableClasses.table} verticalSpacing="sm" horizontalSpacing="lg">
            <Table.Thead bg="var(--jurnal-color-table-header)">
              <Table.Tr>
                {(['number', 'date', 'deliveryNote', 'received', 'status'] as const).map((key) => (
                  <Table.Th key={key} ta={key === 'received' ? 'right' : undefined}>
                    <Text size="xs" fw={700} c="dark.7" tt="uppercase">
                      {t(`orders.detail.receiptsCol.${key}`)}
                    </Text>
                  </Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {receipts.map((receipt) => (
                <Table.Tr key={receipt.id}>
                  <Table.Td>
                    <Anchor
                      component={Link}
                      to={routes.purchases.receiptDetail.replace(':id', receipt.id)}
                      size="sm"
                      fw={700}
                    >
                      {receipt.number}
                    </Anchor>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">{formatDay(receipt.date, currentLanguage)}</Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">{receipt.deliveryNote || '—'}</Text>
                  </Table.Td>
                  <Table.Td ta="right">
                    <Text size="sm" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {receipt.receivedQuantityLabel ||
                        receiptQuantities(receipt.items, 'receivedQty')}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <StatusBadge status={receipt.displayStatus} label={receipt.statusLabel} />
                  </Table.Td>
                </Table.Tr>
              ))}
              {pendingRefs.map((ref) => (
                <Table.Tr key={ref.id}>
                  <Table.Td>
                    <Anchor
                      component={Link}
                      to={routes.purchases.receiptDetail.replace(':id', ref.id)}
                      size="sm"
                      fw={700}
                    >
                      {ref.number}
                    </Anchor>
                  </Table.Td>
                  <Table.Td>—</Table.Td>
                  <Table.Td>—</Table.Td>
                  <Table.Td ta="right">—</Table.Td>
                  <Table.Td>
                    <StatusBadge status={ref.status as PurchaseStatus} />
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      )}
    </SectionCard>
  );
};

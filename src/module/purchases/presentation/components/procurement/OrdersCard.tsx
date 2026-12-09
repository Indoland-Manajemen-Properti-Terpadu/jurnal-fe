import { Anchor, Paper, Skeleton, Table, Text } from '@mantine/core';
import { IconShoppingCart } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import type { PurchaseStatus } from '@/module/purchases/domain/purchaseStatus';
import { useTranslation } from '@/i18n';
import type { OrderRef } from '@/module/purchases/domain/procurement';
import { detailPath } from '@/module/purchases/presentation/components/hub/documentPaths';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import { StatusBadge } from '@/module/purchases/presentation/components/shared/StatusBadge';
import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';
import { orderStatusLabelKey } from '@/module/purchases/presentation/components/orders/orderStatusLabel';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';
import { useOrder } from '@/module/purchases/presentation/hooks/usePurchaseQueries';

const OrderRow = ({ order }: Readonly<{ order: OrderRef }>) => {
  const { t } = useTranslation('purchases');
  const detail = useOrder(order.id);
  const statusLabelKey = orderStatusLabelKey(order.status, order.isService);
  const statusLabel = statusLabelKey ? t(statusLabelKey) : undefined;
  const dpp = detail.data ? detail.data.subtotal - detail.data.discountAmount : null;

  return (
    <Table.Tr>
      <Table.Td>
        <Anchor component={Link} to={detailPath('order', order.id)} fw={700}>
          {order.number}
        </Anchor>
      </Table.Td>
      <Table.Td>
        {detail.isLoading ? <Skeleton height={20} width={140} /> : detail.data?.vendor.name || '—'}
      </Table.Td>
      <Table.Td>
        <StatusBadge
          status={order.status as PurchaseStatus}
          label={statusLabel}
          englishLabel={statusLabel}
        />
      </Table.Td>
      <Table.Td ta="right" fw={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
        {detail.isLoading ? (
          <Skeleton height={20} width={120} ml="auto" />
        ) : dpp === null ? (
          '—'
        ) : (
          formatAmount(dpp)
        )}
      </Table.Td>
    </Table.Tr>
  );
};

/** The PO / SPK the approved procurement created, one per winning vendor. */
export const OrdersCard = ({ orders }: Readonly<{ orders: OrderRef[] }>) => {
  const { t } = useTranslation('purchases');
  if (orders.length === 0) return null;
  return (
    <SectionCard
      icon={IconShoppingCart}
      title={t('procurement.orders.title')}
      subtitle={t('procurement.orders.subtitle')}
    >
      <Paper withBorder radius="md" p={0} bg="white" style={{ overflow: 'hidden' }}>
        <Table.ScrollContainer minWidth={640} type="native">
          <Table className={tableClasses.table} verticalSpacing="md" horizontalSpacing="md">
            <Table.Thead bg="var(--jurnal-color-table-header)">
              <Table.Tr>
                <Table.Th w="25%">
                  <Text size="xs" fw={700} c="dark.7" tt="uppercase">
                    {t('procurement.orders.columns.number')}
                  </Text>
                </Table.Th>
                <Table.Th w="25%">
                  <Text size="xs" fw={700} c="dark.7" tt="uppercase">
                    {t('procurement.orders.columns.vendor')}
                  </Text>
                </Table.Th>
                <Table.Th w="25%">
                  <Text size="xs" fw={700} c="dark.7" tt="uppercase">
                    {t('procurement.orders.columns.status')}
                  </Text>
                </Table.Th>
                <Table.Th w="25%" ta="right">
                  <Text size="xs" fw={700} c="dark.7" tt="uppercase">
                    {t('procurement.orders.columns.valueDpp')}
                  </Text>
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {orders.map((order) => (
                <OrderRow key={order.id} order={order} />
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>
    </SectionCard>
  );
};

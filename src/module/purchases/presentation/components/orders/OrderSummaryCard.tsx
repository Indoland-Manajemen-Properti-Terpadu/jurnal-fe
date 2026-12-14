import { OrderAdvanceCard } from '@/module/purchases/presentation/components/orders/OrderAdvanceCard';
import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';
import { Anchor, Group, Paper, Progress, Stack, Table, Text } from '@mantine/core';
import { IconClipboardText, IconListDetails, IconSend, IconWallet } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { useWarehouse } from '@/module/inventory';
import type { PurchaseBill, PurchaseOrder } from '@/module/purchases/domain/purchaseDocuments';
import { InfoGrid } from '@/module/purchases/presentation/components/shared/InfoGrid';
import { StatusBadge } from '@/module/purchases/presentation/components/shared/StatusBadge';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import {
  formatAmount,
  formatDay,
  formatQuantity,
} from '@/module/purchases/presentation/components/shared/format';
import { routes } from '@/router/routes';

const Progress2 = ({
  done,
  total,
  label,
}: Readonly<{ done: number; total: number; label: string }>) => (
  <div style={{ minWidth: 90 }}>
    <Text size="sm" style={{ whiteSpace: 'nowrap' }}>
      {formatQuantity(done)} / {formatQuantity(total)}
    </Text>
    <Progress
      value={total > 0 ? Math.min(100, (done / total) * 100) : 0}
      size={4}
      radius="xl"
      color="primary"
      aria-label={label}
    />
  </div>
);

/** Header facts, the way the order is sent, the advance and the item lines of a PO / SPK. */
export const OrderSummaryCard = ({
  order,
  orderBills,
  canCancelAdvancePermission,
  isCancelAdvancePending,
  onCancelAdvance,
}: Readonly<{
  order: PurchaseOrder;
  orderBills: PurchaseBill[];
  canCancelAdvancePermission?: boolean;
  isCancelAdvancePending?: boolean;
  onCancelAdvance?: (requestId: string, reason: string) => Promise<unknown>;
}>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const label = order.documentLabel;
  const advanceBillIds = new Set((order.advanceState?.bills ?? []).map((bill) => bill.id));
  const advanceLines = orderBills
    .filter((bill) => advanceBillIds.has(bill.id))
    .flatMap((bill) => bill.items);
  const hasSeparateCommercialItems = order.commercialItems?.some(
    (item) =>
      item.physicalItemId && item.billingItemId && item.physicalItemId !== item.billingItemId
  );
  const displayItems =
    hasSeparateCommercialItems && order.commercialItems
      ? order.commercialItems.map((item) => ({
          ...item,
          specification: '',
          taxName: '',
          status: undefined,
          statusLabel: undefined,
          billOnly: false,
        }))
      : order.items.map((item) => ({
          ...item,
          taxName: item.taxes?.length
            ? item.taxes.map((tax) => tax.name).join(', ')
            : (item.tax?.name ?? ''),
        }));
  const isFullUpfront =
    order.finalAmount > 0 &&
    (order.advanceState?.amount ?? order.advance.amount) >= order.finalAmount;
  const warehouse = useWarehouse(order.deliveryAddress ? undefined : order.warehouse?.id);
  const warehouseAddress = [
    warehouse.data?.address,
    warehouse.data?.city,
    warehouse.data?.postalCode,
  ]
    .filter(Boolean)
    .join(', ');
  const shippingAddress = order.deliveryAddress.trim() || warehouseAddress;

  return (
    <Stack gap="lg">
      <SectionCard
        icon={IconClipboardText}
        label
        flush
        title={t('orders.detail.infoTitle', { label })}
        subtitle={t('orders.detail.infoSubtitle')}
      >
        <InfoGrid
          items={[
            { label: t('common.vendor'), value: order.vendor.name },
            {
              label: t('orders.detail.fromRequest'),
              value: order.purchaseRequestId ? (
                <Anchor
                  component={Link}
                  to={routes.purchases.requestDetail.replace(':id', order.purchaseRequestId)}
                  size="sm"
                  fw={500}
                >
                  {order.purchaseRequestNumber || t('orders.detail.openRequest')}
                </Anchor>
              ) : null,
            },
            { label: t('orders.form.date'), value: formatDay(order.date, currentLanguage) },
            {
              label: t('orders.form.expectedDate'),
              value: formatDay(order.expectedDate, currentLanguage),
            },
            {
              label: t('orders.form.paymentTerm'),
              value: (
                <Stack gap="sm">
                  <Text fw={700}>
                    {order.effectivePaymentTermLabel || order.paymentTermName || ''}
                  </Text>
                  {isFullUpfront && (
                    <Paper withBorder radius="md" p="sm">
                      <Group justify="space-between" gap="xs" wrap="wrap">
                        <Text size="sm" fw={700}>
                          {t('orders.detail.fullUpfront')}{' '}
                          <Text span c="primary" fw={700}>
                            100%
                          </Text>
                        </Text>
                        <Text size="sm" fw={700}>
                          {formatAmount(order.finalAmount)}
                        </Text>
                      </Group>
                      <Text size="xs" c="dimmed">
                        {t(
                          order.isService
                            ? 'orders.detail.fullUpfrontDueService'
                            : 'orders.detail.fullUpfrontDueGoods'
                        )}
                      </Text>
                    </Paper>
                  )}
                </Stack>
              ),
            },
            {
              label: t('orders.form.deliveryAddress'),
              value: order.warehouse?.name || order.deliveryAddress,
              sub: order.warehouse?.name
                ? shippingAddress ||
                  t(
                    warehouse.isLoading
                      ? 'orders.detail.addressLoading'
                      : 'orders.detail.addressUnavailable'
                  )
                : undefined,
            },
            { label: t('common.memo'), value: order.memo, span: 2 },
          ]}
        />
      </SectionCard>

      {order.status !== 'DRAFT' && (
        <SectionCard
          icon={IconSend}
          label
          flush
          title={t('orders.detail.sentTitle')}
          subtitle={t(
            order.sent.byEmail ? 'orders.detail.sentByEmail' : 'orders.detail.sentMarked'
          )}
        >
          <InfoGrid
            items={[
              { label: t('orders.send.to'), value: order.sent.to },
              { label: t('orders.send.cc'), value: order.sent.cc.join(', ') },
              { label: t('orders.send.note'), value: order.sent.note, span: 2 },
            ]}
          />
        </SectionCard>
      )}

      {order.advanceState && !isFullUpfront && (
        <OrderAdvanceCard
          advance={order.advanceState}
          advanceLines={advanceLines}
          orderId={order.id}
          canCancelAdvancePermission={canCancelAdvancePermission}
          isCancelPending={isCancelAdvancePending}
          onCancelAdvance={onCancelAdvance}
        />
      )}

      {order.advance.amount > 0 && !order.advanceState && !isFullUpfront && (
        <SectionCard
          icon={IconWallet}
          label
          flush
          title={t('orders.detail.advanceTitle')}
          subtitle={t('orders.detail.advanceSubtitle')}
        >
          <InfoGrid
            items={[
              {
                label: t('orders.detail.advance.amount'),
                value: formatAmount(order.advance.amount),
              },
              {
                label: t('orders.detail.advance.requested'),
                value: formatAmount(order.advance.requested),
              },
              { label: t('orders.detail.advance.paid'), value: formatAmount(order.advance.paid) },
              { label: t('orders.detail.advance.used'), value: formatAmount(order.advance.used) },
              {
                label: t('orders.detail.advance.available'),
                value: formatAmount(order.advance.available),
              },
            ]}
          />
        </SectionCard>
      )}

      <SectionCard
        icon={IconListDetails}
        flush
        title={t('orders.detail.itemsTitle')}
        subtitle={t('orders.detail.itemsSubtitle')}
        count={t('orders.detail.itemsCount', { count: displayItems.length })}
      >
        <Table.ScrollContainer type="native" minWidth={order.isService ? 850 : 760}>
          <Table className={tableClasses.table} verticalSpacing="sm" horizontalSpacing="lg">
            <Table.Thead bg="var(--jurnal-color-table-header)">
              <Table.Tr>
                {[
                  'item',
                  ...(order.isService ? ['status'] : []),
                  'received',
                  'billed',
                  'unitPrice',
                  'amount',
                ].map((key) => (
                  <Table.Th
                    key={key}
                    ta={key === 'unitPrice' || key === 'amount' ? 'right' : undefined}
                  >
                    <Text size="xs" fw={700} c="dark.7">
                      {t(`orders.detail.col.${key}`)}
                    </Text>
                  </Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {displayItems.map((item) => (
                <Table.Tr key={item.id}>
                  <Table.Td>
                    <Text size="sm" fw={700}>
                      {item.description || '-'}
                    </Text>
                    {item.specification && (
                      <Text size="xs" c="dimmed">
                        {item.specification}
                      </Text>
                    )}
                    <Text size="xs" c="dimmed">
                      {formatQuantity(item.quantity)} {item.unitName ?? ''}
                      {item.taxName ? ` · ${item.taxName}` : ''}
                    </Text>
                  </Table.Td>
                  {order.isService && (
                    <Table.Td>
                      {item.status && <StatusBadge status={item.status} label={item.statusLabel} />}
                    </Table.Td>
                  )}
                  <Table.Td>
                    {item.billOnly ? (
                      <Text size="xs" c="dimmed">
                        {t('orders.detail.billOnly')}
                      </Text>
                    ) : (
                      <Progress2
                        done={item.receivedQty}
                        total={item.quantity}
                        label={t('orders.detail.receivedAria')}
                      />
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Progress2
                      done={item.billedQty}
                      total={item.quantity}
                      label={t('orders.detail.billedAria')}
                    />
                  </Table.Td>
                  <Table.Td ta="right" style={{ whiteSpace: 'nowrap' }}>
                    {formatAmount(item.unitPrice)}
                  </Table.Td>
                  <Table.Td ta="right" style={{ whiteSpace: 'nowrap' }}>
                    {formatAmount(item.amount)}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </SectionCard>
    </Stack>
  );
};

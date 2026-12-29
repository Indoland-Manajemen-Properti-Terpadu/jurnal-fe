import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';
import { Anchor, Table, Text } from '@mantine/core';
import { IconClipboardText, IconListDetails } from '@tabler/icons-react';
import { Link, generatePath } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import type {
  GoodsReceipt,
  OrderSchedule,
  ReceiptItem,
} from '@/module/purchases/domain/purchaseDocuments';
import { fromMinor, sumMinor, toMinor } from '@/lib/money/money';
import { InfoGrid } from '@/module/purchases/presentation/components/shared/InfoGrid';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import {
  formatAmount,
  formatDay,
  formatQuantity,
} from '@/module/purchases/presentation/components/shared/format';
import { routes } from '@/router/routes';

const numeric = { whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' } as const;
const recordedValue = (item: ReceiptItem) =>
  Number(fromMinor(sumMinor([toMinor(item.accrualAmount), toMinor(item.advanceAmount ?? 0)])));

interface ReceiptSummaryCardProps {
  receipt: GoodsReceipt;
  section: 'info' | 'lines';
  orderSchedules?: Record<string, Pick<OrderSchedule, 'kind' | 'seq' | 'of'>>;
}

/** Who delivered what, when, against which order, and the value recognised for it. */
export const ReceiptSummaryCard = ({
  receipt,
  section,
  orderSchedules,
}: Readonly<ReceiptSummaryCardProps>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const total = Number(
    fromMinor(sumMinor(receipt.items.map((item) => toMinor(recordedValue(item)))))
  );
  const service = receipt.kind === 'SERVICE';
  const showAccrual = !service || receipt.status === 'POSTED' || receipt.status === 'VOID';

  return (
    <>
      {section === 'info' && (
        <SectionCard
          icon={IconClipboardText}
          label
          flush
          title={t('receipts.detail.infoTitle', { label: receipt.documentLabel })}
          subtitle={t(
            service ? 'receipts.detail.infoSubtitleService' : 'receipts.detail.infoSubtitle'
          )}
        >
          <InfoGrid
            items={[
              { label: t('common.vendor'), value: receipt.vendor.name },
              {
                label: t('receipts.detail.order'),
                value: (
                  <Anchor
                    component={Link}
                    to={routes.purchases.orderDetail.replace(':id', receipt.purchaseOrderId)}
                    size="sm"
                    fw={700}
                  >
                    {receipt.purchaseOrderNumber || t('receipts.detail.viewOrder')}
                  </Anchor>
                ),
              },
              {
                label: t('receipts.detail.receivedOn'),
                value: formatDay(receipt.date, currentLanguage),
              },
              ...(service
                ? []
                : [{ label: t('receipts.form.warehouse'), value: receipt.warehouse?.name ?? '' }]),
              {
                label: t(
                  service ? 'receipts.form.deliveryNoteService' : 'receipts.form.deliveryNote'
                ),
                value: receipt.deliveryNote,
              },
              {
                label: t('receipts.detail.bills'),
                value:
                  receipt.billRefs.length > 0
                    ? receipt.billRefs.map((bill) => bill.number).join(', ')
                    : '',
              },
              ...(showAccrual && receipt.journalId
                ? [
                    {
                      label: t('receipts.detail.journalLabel'),
                      value: (
                        <Anchor
                          component={Link}
                          to={generatePath(routes.journalEntries.detail, {
                            idTransaction: receipt.journalId,
                          })}
                          size="sm"
                          fw={700}
                        >
                          {t('receipts.detail.viewJournal')}
                        </Anchor>
                      ),
                      sub: t('receipts.detail.journalNote'),
                    },
                  ]
                : []),
              ...(receipt.memo
                ? [
                    {
                      label: t('common.memo'),
                      value: receipt.memo,
                      span: 2 as const,
                    },
                  ]
                : []),
            ]}
          />
        </SectionCard>
      )}

      {section === 'lines' && (
        <SectionCard
          icon={IconListDetails}
          flush
          title={t(service ? 'receipts.detail.linesTitleService' : 'receipts.detail.linesTitle')}
          subtitle={t('receipts.detail.linesSubtitle')}
          count={t('receipts.detail.itemsCount', { count: receipt.items.length })}
        >
          <Table.ScrollContainer type="native" minWidth={520}>
            <Table className={tableClasses.table} verticalSpacing="sm" horizontalSpacing="lg">
              <Table.Thead bg="var(--jurnal-color-table-header)">
                <Table.Tr>
                  {[
                    'item',
                    'quantity',
                    ...(service ? [] : ['rejected']),
                    ...(showAccrual ? ['accrual'] : []),
                  ].map((key) => (
                    <Table.Th key={key} ta={key === 'item' ? undefined : 'right'}>
                      <Text size="xs" fw={700} c="dark.7">
                        {t(`receipts.detail.col.${key}`)}
                      </Text>
                    </Table.Th>
                  ))}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {receipt.items.map((item) => (
                  <Table.Tr key={item.id}>
                    <Table.Td>
                      <Text size="sm" fw={700}>
                        {item.description || item.product?.name || '-'}
                      </Text>
                      {orderSchedules?.[item.purchaseOrderItemId]?.kind === 'TERM' && (
                        <Text size="xs" c="dimmed">
                          {t('orders.schedule.TERM', {
                            seq: orderSchedules[item.purchaseOrderItemId].seq,
                            of: orderSchedules[item.purchaseOrderItemId].of,
                          })}
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td ta="right" style={numeric}>
                      <Text size="sm">
                        {formatQuantity(item.receivedQty)} {item.product?.unitName}
                      </Text>
                    </Table.Td>
                    {!service && (
                      <Table.Td ta="right" style={numeric}>
                        <Text size="sm" c={item.rejectedQty > 0 ? undefined : 'dimmed'}>
                          {formatQuantity(item.rejectedQty)}
                        </Text>
                      </Table.Td>
                    )}
                    {showAccrual && (
                      <Table.Td ta="right" style={numeric}>
                        <Text size="sm" fw={500}>
                          {formatAmount(recordedValue(item))}
                        </Text>
                        {item.amount !== undefined && (
                          <Text size="xs" c="dimmed">
                            {t('receipts.detail.gross')}: {formatAmount(item.amount)}
                          </Text>
                        )}
                        {item.discountAmount !== undefined && (
                          <Text size="xs" c="dimmed">
                            {t('receipts.detail.discount')}: {formatAmount(item.discountAmount)}
                          </Text>
                        )}
                        {(item.freightAmount ?? 0) !== 0 && (
                          <Text size="xs" c="dimmed">
                            {t('receipts.detail.freight')}: {formatAmount(item.freightAmount ?? 0)}
                          </Text>
                        )}
                      </Table.Td>
                    )}
                  </Table.Tr>
                ))}
              </Table.Tbody>
              {showAccrual && (
                <Table.Tfoot>
                  <Table.Tr>
                    <Table.Td colSpan={service ? 2 : 3}>
                      <Text size="sm" fw={700}>
                        {t('receipts.detail.totalAccrual')}
                      </Text>
                    </Table.Td>
                    <Table.Td ta="right" style={numeric}>
                      <Text size="sm" fw={700}>
                        {formatAmount(total)}
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                </Table.Tfoot>
              )}
            </Table>
          </Table.ScrollContainer>
        </SectionCard>
      )}
    </>
  );
};

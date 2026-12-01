import { useMemo } from 'react';
import { Alert, Box, Button, Group, Paper, Stack, Table, Text } from '@mantine/core';
import { IconDownload } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { SaleOrder } from '@/module/sales/domain/saleOrder';
import { orderAttachmentFilename } from '@/module/sales/domain/saleDocFormat';
import { formatDate } from '@/module/sales/domain/saleFormat';
import { formatMoneyAt } from '@/utils/formatMoney';
import { downloadBlob } from '../../hooks/downloadBlob';
import { useOrderPdfPreview } from '../../hooks/useOrderQueries';

const formatQuantity = (value: number): string =>
  new Intl.NumberFormat('id-ID', { maximumFractionDigits: 4 }).format(value);

export function OrderSendPreview({ order }: Readonly<{ order: SaleOrder }>) {
  const { t } = useTranslation('salesOrders');
  const pdfQuery = useOrderPdfPreview(order.id);
  const filename = orderAttachmentFilename(order.transactionNumber);
  const itemCount = order.items.length;
  const items = useMemo(
    () =>
      order.items.map((item, index) => ({
        ...item,
        key: item.id || `${item.description}-${index}`,
        label: item.product?.name || item.description || '—',
        lineTotal: item.amount - item.discountAmount + item.taxAmount,
      })),
    [order.items]
  );

  return (
    <Stack gap="xs" miw={0}>
      <Group justify="space-between" align="center">
        <Text size="sm" fw={600}>
          {t('send.attachment')}
        </Text>
        <Button
          size="sm"
          variant="subtle"
          leftSection={<IconDownload size={16} />}
          loading={pdfQuery.isPending}
          disabled={!pdfQuery.data}
          onClick={() => pdfQuery.data && downloadBlob(pdfQuery.data, filename)}
        >
          {t('send.download')}
        </Button>
      </Group>
      <Text size="sm" c="dimmed" truncate>
        {filename}
      </Text>
      <Paper
        withBorder
        radius="sm"
        bg="gray.0"
        h={{ base: 300, sm: 420 }}
        p="sm"
        role="region"
        aria-label={t('send.previewTitle', { number: order.transactionNumber })}
      >
        <Box
          bg="var(--jurnal-color-surface)"
          h="100%"
          style={{ overflow: 'auto', boxShadow: '0 0 2px var(--jurnal-color-border-muted)' }}
        >
          <Group justify="space-between" align="flex-start" bg="primary.9" p="md" wrap="nowrap">
            <div style={{ minWidth: 0 }}>
              <Text size="sm" fw={700} c="white">
                {t('send.previewDocumentTitle')}
              </Text>
              <Text size="xs" c="white" truncate>
                {order.customer?.displayName || '—'}
              </Text>
            </div>
            <Text size="xs" fw={600} c="white" ta="right" style={{ flexShrink: 0 }}>
              {order.transactionNumber}
            </Text>
          </Group>
          <Stack gap="md" p="md">
            <Group justify="space-between" align="flex-start" gap="xs" wrap="wrap">
              <div>
                <Text size="xs" c="dimmed">
                  {t('detail.customer')}
                </Text>
                <Text size="xs" fw={600}>
                  {order.customer?.displayName || '—'}
                </Text>
                {order.customer?.emails[0] && (
                  <Text size="xs" c="dimmed" style={{ overflowWrap: 'anywhere' }}>
                    {order.customer.emails[0]}
                  </Text>
                )}
              </div>
              <div>
                <Text size="xs" c="dimmed">
                  {t('detail.date')}
                </Text>
                <Text size="xs">{formatDate(order.transactionDate)}</Text>
              </div>
              <div>
                <Text size="xs" c="dimmed">
                  {t('detail.targetDate')}
                </Text>
                <Text size="xs">{formatDate(order.targetDate)}</Text>
              </div>
              {order.paymentTerm && (
                <div>
                  <Text size="xs" c="dimmed">
                    {t('detail.paymentTerm')}
                  </Text>
                  <Text size="xs">{order.paymentTerm.name}</Text>
                </div>
              )}
            </Group>

            <Table
              horizontalSpacing="xs"
              verticalSpacing="xs"
              striped
              withTableBorder={false}
              style={{ tableLayout: 'fixed' }}
            >
              <Table.Thead bg="gray.0">
                <Table.Tr>
                  <Table.Th w="42%">{t('detail.colItem')}</Table.Th>
                  <Table.Th ta="right" w="12%">
                    {t('detail.colQuantity')}
                  </Table.Th>
                  <Table.Th ta="right" w="23%">
                    {t('detail.colUnitPrice')}
                  </Table.Th>
                  <Table.Th ta="right" w="23%">
                    {t('detail.colAmount')}
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {items.map((item) => (
                  <Table.Tr key={item.key}>
                    <Table.Td>
                      <Text size="xs" lineClamp={2}>
                        {item.label}
                      </Text>
                    </Table.Td>
                    <Table.Td ta="right">
                      <Text size="xs">{formatQuantity(item.quantity)}</Text>
                    </Table.Td>
                    <Table.Td ta="right">
                      <Text size="xs" style={{ whiteSpace: 'nowrap' }}>
                        {formatMoneyAt(item.unitPrice, 2)}
                      </Text>
                    </Table.Td>
                    <Table.Td ta="right">
                      <Text size="xs" style={{ whiteSpace: 'nowrap' }}>
                        {formatMoneyAt(item.lineTotal, 2)}
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                ))}
                {itemCount === 0 && (
                  <Table.Tr>
                    <Table.Td colSpan={4}>
                      <Text size="xs" c="dimmed" ta="center">
                        {t('send.previewNoItems')}
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                )}
              </Table.Tbody>
            </Table>

            <Stack gap={3} align="flex-end">
              <Text size="xs">
                {t('detail.subtotal')}: {formatMoneyAt(order.subtotal, 2)}
              </Text>
              {order.discountAmount > 0 && (
                <Text size="xs">
                  {t('detail.discount')}: −{formatMoneyAt(order.discountAmount, 2)}
                </Text>
              )}
              {order.taxAmount > 0 && (
                <Text size="xs">
                  {t('detail.tax')}: {formatMoneyAt(order.taxAmount, 2)}
                </Text>
              )}
              <Text size="sm" fw={700} ta="right">
                {t('detail.total')}: {formatMoneyAt(order.total, 2)}
              </Text>
            </Stack>
          </Stack>
        </Box>
      </Paper>
      <Text size="xs" c="dimmed">
        {t('send.previewHint')}
      </Text>
      {pdfQuery.isError && (
        <Alert color="orange" title={t('send.previewFailed')}>
          <Group justify="space-between" align="center" gap="xs">
            <Text size="xs">{t('send.previewFailedHint')}</Text>
            <Button size="compact-xs" variant="light" onClick={() => pdfQuery.refetch()}>
              {t('send.previewRetry')}
            </Button>
          </Group>
        </Alert>
      )}
    </Stack>
  );
}

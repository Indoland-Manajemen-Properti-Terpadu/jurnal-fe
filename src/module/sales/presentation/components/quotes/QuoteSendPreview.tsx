import { Box, Group, Stack, Table, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { SaleQuote } from '@/module/sales/domain/saleQuote';
import { saleDocPayable } from '@/module/sales/domain/saleDocument';
import { formatDate } from '@/module/sales/domain/saleFormat';
import { formatMoneyAt } from '@/utils/formatMoney';

export function QuoteSendPreview({ quote }: Readonly<{ quote: SaleQuote }>) {
  const { t } = useTranslation('salesQuotes');

  return (
    <Box bg="white" h="100%" style={{ overflowY: 'auto' }}>
      <Group justify="space-between" align="flex-start" bg="primary.9" p="md">
        <div>
          <Text size="sm" fw={700} c="white">
            {t('send.previewTitle')}
          </Text>
          <Text size="xs" c="white">
            {quote.customer?.displayName || '—'}
          </Text>
        </div>
        <Text size="xs" fw={600} c="white">
          {quote.transactionNumber}
        </Text>
      </Group>
      <Stack gap="md" p="md">
        <Group justify="space-between" align="flex-start" gap="xs">
          <div>
            <Text size="xs" c="dimmed">
              {t('detail.customer')}
            </Text>
            <Text size="xs" fw={600}>
              {quote.customer?.displayName || '—'}
            </Text>
          </div>
          <div>
            <Text size="xs" c="dimmed">
              {t('detail.date')}
            </Text>
            <Text size="xs">{formatDate(quote.transactionDate)}</Text>
          </div>
          <div>
            <Text size="xs" c="dimmed">
              {t('detail.validUntil')}
            </Text>
            <Text size="xs">{formatDate(quote.validUntil)}</Text>
          </div>
        </Group>
        <Table horizontalSpacing="xs" verticalSpacing="xs" striped>
          <Table.Thead bg="gray.0">
            <Table.Tr>
              <Table.Th>{t('detail.colItem')}</Table.Th>
              <Table.Th ta="right">{t('detail.colQuantity')}</Table.Th>
              <Table.Th ta="right">{t('detail.colAmount')}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {quote.items.map((item, index) => (
              <Table.Tr key={item.id || index}>
                <Table.Td>
                  <Text size="xs">{item.product?.name || item.description || '—'}</Text>
                </Table.Td>
                <Table.Td ta="right">
                  <Text size="xs">{item.quantity}</Text>
                </Table.Td>
                <Table.Td ta="right">
                  <Text size="xs" style={{ whiteSpace: 'nowrap' }}>
                    {formatMoneyAt(
                      item.amount -
                        item.discountAmount +
                        item.taxAmount -
                        (item.withholdingAmount ?? 0),
                      2
                    )}
                  </Text>
                </Table.Td>
              </Table.Tr>
            ))}
          </Table.Tbody>
        </Table>
        <Stack gap={3} align="flex-end">
          <Text size="xs">
            {t('detail.subtotal')}: {formatMoneyAt(quote.subtotal, 2)}
          </Text>
          {quote.discountAmount > 0 && (
            <Text size="xs">
              {t('detail.discount')}: −{formatMoneyAt(quote.discountAmount, 2)}
            </Text>
          )}
          {quote.taxBreakdown?.length
            ? quote.taxBreakdown.map((tax) => (
                <Text key={tax.tax} size="xs">
                  {tax.name}: {tax.effect === 'deduct' ? '−' : '+'}
                  {formatMoneyAt(tax.amount, 2)}
                </Text>
              ))
            : quote.taxAmount > 0 && (
                <Text size="xs">
                  {t('detail.tax')}: {formatMoneyAt(quote.taxAmount, 2)}
                </Text>
              )}
          <Text size="sm" fw={700}>
            {t('detail.total')}: {formatMoneyAt(saleDocPayable(quote), 2)}
          </Text>
        </Stack>
      </Stack>
    </Box>
  );
}

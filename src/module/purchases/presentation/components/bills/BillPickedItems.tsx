import { Alert, Badge, Box, Group, Paper, Stack, Table, Text } from '@mantine/core';
import { IconAlertTriangle } from '@tabler/icons-react';
import { NumberInput } from '@/components/NumberInput/NumberInput';
import { useTranslation } from '@/i18n';
import type { BillEstimate, PickedSource } from '@/module/purchases/domain/billSources';
import type { BillPreview } from '@/module/purchases/infrastructure/purchaseBillPreview';
import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';
import {
  formatAmount,
  formatQuantity,
} from '@/module/purchases/presentation/components/shared/format';
import visualClasses from './BillWizardVisual.module.css';

const COLUMNS = ['item', 'from', 'open', 'qty', 'price', 'amount'] as const;
const RIGHT = new Set(['open', 'price', 'amount']);

/** The lines the bill will take from the selected receipt or order. */
export const BillPickedItems = ({
  source,
  estimate,
  onQuantity,
}: Readonly<{
  source: PickedSource;
  estimate: BillEstimate;
  /** Called with the row key and the quantity typed for it. */
  onQuantity: (key: string, quantity: number) => void;
}>) => {
  const { t } = useTranslation('purchases');
  return (
    <Stack gap="md">
      <Paper withBorder radius="md" style={{ overflow: 'hidden' }}>
        <Box style={{ overflowX: 'auto' }}>
          <Table
            miw={760}
            className={tableClasses.table}
            verticalSpacing="sm"
            horizontalSpacing="md"
          >
            <Table.Thead bg="var(--jurnal-color-table-header)">
              <Table.Tr>
                {COLUMNS.map((key) => (
                  <Table.Th key={key} ta={RIGHT.has(key) ? 'right' : undefined}>
                    <Text size="xs" fw={700} c="dark.7">
                      {t(
                        source === 'ORDER' && key === 'from'
                          ? 'bills.wizard.itemCol.order'
                          : source === 'ORDER' && key === 'price'
                            ? 'bills.wizard.itemCol.priceOrder'
                            : `bills.wizard.itemCol.${key}`
                      )}
                    </Text>
                  </Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {estimate.rows.map((row) => (
                <Table.Tr key={row.key}>
                  <Table.Td>
                    <Group gap="xs" wrap="nowrap">
                      <Text size="sm" fw={700}>
                        {row.displayItem?.description ?? row.description}
                      </Text>
                      {row.isAdvance && !row.displayItem && (
                        <Badge variant="light" color="primary" radius="sm" size="sm">
                          {t('bills.wizard.advanceTag')}
                        </Badge>
                      )}
                    </Group>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm" c="dimmed">
                      {row.from}
                    </Text>
                  </Table.Td>
                  <Table.Td ta="right">
                    <Text size="sm">{row.displayItem ? '—' : formatQuantity(row.max)}</Text>
                  </Table.Td>
                  <Table.Td>
                    {row.displayItem ? (
                      <Text size="sm">
                        {formatQuantity(row.displayItem.quantity)} {row.displayItem.unitName ?? ''}
                      </Text>
                    ) : (
                      <NumberInput
                        aria-label={t('bills.wizard.qtyAria', { name: row.description })}
                        value={row.qty}
                        onChange={(value) =>
                          onQuantity(
                            row.key,
                            value === '' ? 0 : Math.min(Math.max(Number(value), 0), row.max)
                          )
                        }
                        min={0}
                        max={row.max}
                        decimalScale={2}
                        thousandSeparator="."
                        decimalSeparator=","
                        radius="md"
                        size="sm"
                        w={116}
                      />
                    )}
                  </Table.Td>
                  <Table.Td ta="right">
                    <Text size="sm">
                      {formatAmount(row.displayItem?.unitPrice ?? row.unitPrice, 2)}
                    </Text>
                  </Table.Td>
                  <Table.Td ta="right">
                    <Text size="sm" fw={700}>
                      {formatAmount(row.displayItem?.amount ?? row.amount, 2)}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Box>
      </Paper>
      {estimate.rows.some((row) => !row.isAdvance) && (
        <Alert
          className={visualClasses.warning}
          color="yellow"
          variant="light"
          radius="md"
          icon={<IconAlertTriangle size={18} />}
          title={t(
            source === 'RECEIPT' ? 'bills.wizard.threeWayTitle' : 'bills.wizard.twoWayTitle'
          )}
        >
          {t(source === 'RECEIPT' ? 'bills.wizard.itemsNote' : 'bills.wizard.itemsNoteOrder')}
        </Alert>
      )}
    </Stack>
  );
};

/** DPP, tax and what the bill adds to payables, right aligned in the grey band under the lines. */
export const BillEstimateSummary = ({
  estimate,
  preview,
  showPaymentStages = false,
}: Readonly<{
  estimate: BillEstimate;
  preview?: BillPreview;
  showPaymentStages?: boolean;
}>) => {
  const { t } = useTranslation('purchases');
  const hasAdvanceOffset =
    preview?.advanceDeductionAmount !== null && preview?.advanceDeductionAmount !== undefined;
  const hasAdvanceContext =
    hasAdvanceOffset ||
    (preview?.payableAfterAdvance !== null && preview?.payableAfterAdvance !== undefined);
  const closingLabel = hasAdvanceContext
    ? t('bills.wizard.summary.payableAfterAdvance')
    : t('bills.wizard.summary.payable');
  const closingAmount = hasAdvanceContext
    ? (preview?.payableAfterAdvance ?? preview?.finalAmount ?? estimate.total)
    : (preview?.finalAmount ?? estimate.total);
  const row = (label: string, value: string) => (
    <Group key={label} justify="space-between" wrap="nowrap" gap="xl">
      <Text size="sm" c="dimmed">
        {label}
      </Text>
      <Text size="sm" fw={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </Text>
    </Group>
  );
  return (
    <Box w="100%">
      <Stack gap={6}>
        {row(
          t('procurement.quote.summaryBeforeTax'),
          formatAmount(preview?.taxBase ?? estimate.subtotal, 2)
        )}
        {preview?.taxDetails?.length
          ? preview.taxDetails.map((detail) =>
              row(
                `${detail.name} (${detail.impact === 'deduct' ? '−' : '+'}${detail.rate}%${detail.dppNumerator && detail.dppDenominator ? ` × DPP ${detail.dppNumerator}/${detail.dppDenominator}` : ''})`,
                `${detail.amount < 0 ? '−' : '+'}${formatAmount(Math.abs(detail.amount), 2)}`
              )
            )
          : (preview?.taxAmount ?? estimate.tax) !== 0 &&
            row(
              estimate.taxRate
                ? t('bills.wizard.summary.taxRate', { rate: estimate.taxRate })
                : t('bills.wizard.summary.tax'),
              `${(preview?.taxAmount ?? estimate.tax) < 0 ? '−' : '+'}${formatAmount(Math.abs(preview?.taxAmount ?? estimate.tax), 2)}`
            )}
        {preview &&
          preview.retentionAmount > 0 &&
          row(t('bills.wizard.summary.retention'), `-${formatAmount(preview.retentionAmount, 2)}`)}
        {preview &&
          preview.withholdingAmount > 0 &&
          !preview.taxDetails?.some((detail) => detail.impact === 'deduct') &&
          row(
            t('bills.wizard.summary.withholding'),
            `-${formatAmount(preview.withholdingAmount, 2)}`
          )}
        {preview &&
          hasAdvanceContext &&
          row(t('bills.wizard.summary.payableBeforeAdvance'), formatAmount(preview.finalAmount, 2))}
        {preview &&
          hasAdvanceOffset &&
          preview.advanceDeductionAmount !== null &&
          preview.advanceDeductionAmount !== undefined &&
          preview.advanceDeductionAmount > 0 &&
          row(
            t('bills.wizard.summary.advanceDeduction'),
            `-${formatAmount(preview.advanceDeductionAmount, 2)}`
          )}
      </Stack>
      <Group
        justify="space-between"
        align="baseline"
        wrap="nowrap"
        gap="xl"
        mt="sm"
        pt="sm"
        pb="sm"
        style={{
          borderTop: '1px solid var(--jurnal-color-border-subtle)',
          borderBottom: '1px dashed var(--jurnal-color-border-subtle)',
        }}
      >
        <Text size="sm" fw={700} c="primary.8">
          {closingLabel}
        </Text>
        <Text fz={22} fw={700} c="primary.8" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {formatAmount(closingAmount, 2)}
        </Text>
      </Group>
      {showPaymentStages && (preview?.paymentStages?.length ?? 0) > 0 && (
        <Stack gap={4} mt="sm">
          <Text size="xs" c="dimmed" fw={600}>
            {t('bills.wizard.summary.paymentStages')}
          </Text>
          {preview?.paymentStages?.map((stage, index) => (
            <Text key={`${stage.label}-${index}`} size="sm">
              {stage.label}
            </Text>
          ))}
        </Stack>
      )}
    </Box>
  );
};

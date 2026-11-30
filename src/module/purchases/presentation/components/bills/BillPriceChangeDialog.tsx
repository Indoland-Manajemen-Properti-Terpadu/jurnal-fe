import { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Group,
  NumberInput,
  Paper,
  Stack,
  Table,
  Text,
  Textarea,
} from '@mantine/core';
import { ModalFrame } from '@/components/Modals/ModalFrame';
import { useTranslation } from '@/i18n';
import { calculateTotals } from '@/module/purchases/domain/purchaseTotals';
import {
  buildPriceChangeInput,
  compareInvoiceTotal,
  openPriceChangeItems,
  validatePriceChangeForm,
  type PriceChangeFormValues,
  type PriceChangeInput,
  type PriceChangeOrderItem,
} from '@/module/purchases/domain/purchasePriceChanges';
import {
  formatAmount,
  formatQuantity,
} from '@/module/purchases/presentation/components/shared/format';

interface PriceChangeBillLine {
  purchaseOrderItemId: string;
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate: number;
}

interface BillPriceChangeDialogProps {
  opened: boolean;
  orderNumber: string;
  orderItems: PriceChangeOrderItem[];
  invoiceNumber: string;
  initialInvoiceTotal: number | '';
  billLines: PriceChangeBillLine[];
  isPriceIncludeTax: boolean;
  discountType: 'percentage' | 'nominal' | null;
  discountValue: number;
  withholdingType: 'percentage' | 'nominal' | null;
  withholdingValue: number;
  precision: number;
  orderLoading: boolean;
  orderError: boolean;
  loading: boolean;
  onRetryOrder: () => void;
  onClose: () => void;
  onSubmit: (input: PriceChangeInput) => void;
}

const MONEY = {
  decimalScale: 4,
  thousandSeparator: '.',
  decimalSeparator: ',',
  hideControls: true,
} as const;

export const BillPriceChangeDialog = ({
  opened,
  orderNumber,
  orderItems,
  invoiceNumber,
  initialInvoiceTotal,
  billLines,
  isPriceIncludeTax,
  discountType,
  discountValue,
  withholdingType,
  withholdingValue,
  precision,
  orderLoading,
  orderError,
  loading,
  onRetryOrder,
  onClose,
  onSubmit,
}: Readonly<BillPriceChangeDialogProps>) => {
  const { t } = useTranslation('purchases');
  const [proposedPrices, setProposedPrices] = useState<PriceChangeFormValues['proposedPrices']>({});
  const [reason, setReason] = useState('');
  const [invoiceTotal, setInvoiceTotal] = useState<number | ''>(initialInvoiceTotal);
  const [editingInvoiceTotal, setEditingInvoiceTotal] = useState(initialInvoiceTotal === '');
  const items = useMemo(() => openPriceChangeItems(orderItems), [orderItems]);
  const values: PriceChangeFormValues = {
    proposedPrices,
    reason,
    vendorInvoiceNumber: invoiceNumber,
    vendorInvoiceTotal: invoiceTotal,
  };
  const errors = validatePriceChangeForm(values, items);
  const billedQuantities = useMemo(
    () =>
      billLines.reduce((quantities, line) => {
        quantities.set(
          line.purchaseOrderItemId,
          (quantities.get(line.purchaseOrderItemId) ?? 0) + line.quantity
        );
        return quantities;
      }, new Map<string, number>()),
    [billLines]
  );
  const totalAfterPriceChange = useMemo(
    () =>
      calculateTotals({
        lines: billLines.map((line) => {
          const proposed = proposedPrices[line.purchaseOrderItemId];
          return {
            quantity: line.quantity,
            unitPrice:
              typeof proposed === 'number' && Number.isFinite(proposed) && proposed >= 0
                ? proposed
                : line.unitPrice,
            taxRate: line.taxRate,
          };
        }),
        isPriceIncludeTax,
        discountType,
        discountValue,
        withholdingType,
        withholdingValue,
      }).total,
    [
      billLines,
      discountType,
      discountValue,
      isPriceIncludeTax,
      proposedPrices,
      withholdingType,
      withholdingValue,
    ]
  );
  const totalMatches =
    typeof invoiceTotal === 'number'
      ? compareInvoiceTotal(invoiceTotal, totalAfterPriceChange, precision)
      : null;
  const totalDifference =
    typeof invoiceTotal === 'number'
      ? formatAmount(Math.abs(invoiceTotal - totalAfterPriceChange))
      : '';

  useEffect(() => {
    if (!opened) return;
    setProposedPrices({});
    setReason('');
    setInvoiceTotal(initialInvoiceTotal);
    setEditingInvoiceTotal(initialInvoiceTotal === '');
  }, [opened, initialInvoiceTotal]);

  const submit = () => {
    if (Object.keys(errors).length > 0) return;
    onSubmit(buildPriceChangeInput(orderItems, values));
  };

  return (
    <ModalFrame
      opened={opened}
      onClose={onClose}
      title={t('bills.priceChange.requestTitle')}
      description={t('bills.priceChange.requestDescription', {
        number: invoiceNumber || '—',
      })}
      size="xl"
      footer={
        <Group justify="space-between" wrap="wrap">
          <Text size="sm" c="dimmed">
            {t('bills.priceChange.requestOrder', { number: orderNumber })}
          </Text>
          <Group gap="sm">
            <Button variant="default" disabled={loading} onClick={onClose}>
              {t('common.cancel')}
            </Button>
            <Button
              loading={loading}
              disabled={
                orderLoading || orderError || items.length === 0 || Object.keys(errors).length > 0
              }
              onClick={submit}
            >
              {t('bills.priceChange.submit')}
            </Button>
          </Group>
        </Group>
      }
    >
      <Stack gap="md">
        {orderLoading && (
          <Text size="sm" c="dimmed">
            {t('bills.priceChange.orderLoading')}
          </Text>
        )}
        {orderError && (
          <Alert color="red" title={t('bills.priceChange.orderError')}>
            <Button size="xs" variant="light" mt="xs" onClick={onRetryOrder}>
              {t('common.retry')}
            </Button>
          </Alert>
        )}
        {!orderLoading && !orderError && items.length === 0 && (
          <Alert color="yellow">{t('bills.priceChange.noOpenItems')}</Alert>
        )}
        {items.length > 0 && (
          <Table.ScrollContainer minWidth={900} type="native">
            <Table verticalSpacing="sm" highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t('bills.priceChange.item')}</Table.Th>
                  <Table.Th ta="right">{t('bills.priceChange.qtyToBill')}</Table.Th>
                  <Table.Th ta="right">{t('bills.priceChange.oldPrice')}</Table.Th>
                  <Table.Th>{t('bills.priceChange.newPrice')}</Table.Th>
                  <Table.Th ta="right">{t('bills.priceChange.impact')}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {items.map((item) => {
                  const quantity = billedQuantities.get(item.purchaseOrderItem) ?? 0;
                  const proposed = proposedPrices[item.purchaseOrderItem];
                  const validPrice =
                    typeof proposed === 'number' && Number.isFinite(proposed) && proposed >= 0;
                  const impact = validPrice ? (proposed - item.oldUnitPrice) * quantity : null;
                  return (
                    <Table.Tr key={item.purchaseOrderItem}>
                      <Table.Td>
                        <Text size="sm" fw={600}>
                          {item.description}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {t('bills.form.openQty', { count: item.openQty })}
                        </Text>
                      </Table.Td>
                      <Table.Td ta="right">{formatQuantity(quantity)}</Table.Td>
                      <Table.Td ta="right" style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {formatAmount(item.oldUnitPrice)}
                      </Table.Td>
                      <Table.Td>
                        <NumberInput
                          aria-label={`${t('bills.priceChange.newPrice')} — ${item.description}`}
                          prefix="Rp "
                          min={0}
                          allowNegative={false}
                          {...MONEY}
                          value={proposedPrices[item.purchaseOrderItem] ?? ''}
                          onChange={(value) =>
                            setProposedPrices((current) => ({
                              ...current,
                              [item.purchaseOrderItem]: value === '' ? '' : Number(value),
                            }))
                          }
                          error={
                            errors.itemPrices ? t('bills.priceChange.itemPriceInvalid') : undefined
                          }
                        />
                      </Table.Td>
                      <Table.Td ta="right" style={{ fontVariantNumeric: 'tabular-nums' }}>
                        {impact === null
                          ? '—'
                          : t('bills.priceChange.impactValue', {
                              sign: impact > 0 ? '+' : impact < 0 ? '−' : '',
                              amount: formatAmount(Math.abs(impact)),
                            })}
                      </Table.Td>
                    </Table.Tr>
                  );
                })}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
        )}

        {editingInvoiceTotal ? (
          <NumberInput
            label={t('bills.priceChange.invoiceTotal')}
            description={t('bills.priceChange.invoiceTotalHint')}
            required
            prefix="Rp "
            min={0}
            allowNegative={false}
            {...MONEY}
            value={invoiceTotal}
            onChange={(value) => setInvoiceTotal(value === '' ? '' : Number(value))}
            error={
              errors.vendorInvoiceTotal
                ? t(
                    errors.vendorInvoiceTotal === 'required'
                      ? 'bills.priceChange.invoiceTotalRequired'
                      : 'bills.priceChange.invoiceTotalInvalid'
                  )
                : undefined
            }
          />
        ) : (
          <Paper withBorder radius="md" p="md" bg="gray.0">
            <Group justify="space-between" align="flex-start" wrap="wrap">
              <Stack gap={4}>
                <Text size="sm" c="dimmed">
                  {t('bills.priceChange.invoiceTotal')}
                </Text>
                <Text fw={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {typeof invoiceTotal === 'number' ? formatAmount(invoiceTotal) : '—'}
                </Text>
              </Stack>
              <Stack gap={4} align="flex-end">
                <Text size="sm" c="dimmed">
                  {t('bills.priceChange.totalAfterPrice')}
                </Text>
                <Text fw={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {formatAmount(totalAfterPriceChange)}
                </Text>
              </Stack>
            </Group>
            {totalMatches === true && (
              <Text size="sm" c="green.8" mt="xs" role="status">
                {t('bills.priceChange.totalMatch')}
              </Text>
            )}
            {totalMatches === false && (
              <Alert color="yellow" variant="light" mt="xs" role="alert">
                {t('bills.priceChange.totalMismatch', { difference: totalDifference })}
              </Alert>
            )}
          </Paper>
        )}

        <Alert color="orange" variant="light" title={t('bills.priceChange.approvalTitle')}>
          {t('bills.priceChange.approvalHint')}
        </Alert>
        <Textarea
          label={t('bills.priceChange.reason')}
          placeholder={t('bills.priceChange.reasonPlaceholder')}
          value={reason}
          onChange={(event) => setReason(event.currentTarget.value)}
          minRows={3}
          autosize
          maxLength={2_000}
          required
          error={
            errors.reason
              ? t(
                  `bills.priceChange.reason${errors.reason === 'required' ? 'Required' : 'TooLong'}`
                )
              : undefined
          }
        />
        {errors.items && (
          <Text size="sm" c="red.7">
            {t('bills.priceChange.changedItemRequired')}
          </Text>
        )}
        {errors.vendorInvoiceNumber && (
          <Text size="sm" c="red.7">
            {t('bills.priceChange.invoiceNumberTooLong')}
          </Text>
        )}
      </Stack>
    </ModalFrame>
  );
};

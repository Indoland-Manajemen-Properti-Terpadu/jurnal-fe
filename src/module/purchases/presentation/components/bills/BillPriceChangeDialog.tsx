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
  ThemeIcon,
} from '@mantine/core';
import { IconCoin } from '@tabler/icons-react';
import { ModalFrame } from '@/components/Modals/ModalFrame';
import { useTranslation } from '@/i18n';
import { calculateTotals } from '@/module/purchases/domain/purchaseTotals';
import {
  buildPriceChangeInput,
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
  orderItems: PriceChangeOrderItem[];
  invoiceNumber: string;
  billLines: PriceChangeBillLine[];
  isPriceIncludeTax: boolean;
  discountType: 'percentage' | 'nominal' | null;
  discountValue: number;
  withholdingType: 'percentage' | 'nominal' | null;
  withholdingValue: number;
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
} as const;

export const BillPriceChangeDialog = ({
  opened,
  orderItems,
  invoiceNumber,
  billLines,
  isPriceIncludeTax,
  discountType,
  discountValue,
  withholdingType,
  withholdingValue,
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
  const items = useMemo(() => openPriceChangeItems(orderItems), [orderItems]);
  const orderPrices = useMemo(
    () => new Map(items.map((item) => [item.purchaseOrderItem, item.oldUnitPrice])),
    [items]
  );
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
  const totals = useMemo(() => {
    const calculate = (prices: PriceChangeFormValues['proposedPrices']) =>
      calculateTotals({
        lines: billLines.map((line) => {
          const proposed = prices[line.purchaseOrderItemId];
          return {
            quantity: line.quantity,
            unitPrice:
              typeof proposed === 'number' && Number.isFinite(proposed) && proposed >= 0
                ? proposed
                : (orderPrices.get(line.purchaseOrderItemId) ?? line.unitPrice),
            taxRate: line.taxRate,
          };
        }),
        isPriceIncludeTax,
        discountType,
        discountValue,
        withholdingType,
        withholdingValue,
      }).total;
    return { before: calculate({}), after: calculate(proposedPrices) };
  }, [
    billLines,
    discountType,
    discountValue,
    isPriceIncludeTax,
    orderPrices,
    proposedPrices,
    withholdingType,
    withholdingValue,
  ]);
  const totalAfterPriceChange = totals.after;
  const totalDifference = totals.after - totals.before;
  const values: PriceChangeFormValues = {
    proposedPrices,
    reason,
    vendorInvoiceNumber: invoiceNumber,
    vendorInvoiceTotal: totalAfterPriceChange,
  };
  const errors = validatePriceChangeForm(values, items);

  useEffect(() => {
    if (!opened) return;
    setProposedPrices({});
    setReason('');
  }, [opened]);

  const submit = () => {
    if (Object.keys(errors).length > 0) return;
    onSubmit(buildPriceChangeInput(orderItems, values));
  };

  return (
    <ModalFrame
      opened={opened}
      onClose={onClose}
      title={
        <Group gap="md" wrap="nowrap">
          <ThemeIcon size={44} radius="md" variant="light" color="primary">
            <IconCoin size={22} />
          </ThemeIcon>
          <Stack gap={2}>
            <Text fw={700} size="md">
              {t('bills.priceChange.requestTitle')}
            </Text>
            <Text size="sm" c="dimmed" fw={400}>
              {t('bills.priceChange.requestDescription', { number: invoiceNumber || '—' })}
            </Text>
          </Stack>
        </Group>
      }
      size="min(1180px, 94vw)"
      scrollBody
      footer={
        <Group justify="space-between" w="100%" wrap="nowrap">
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
      }
    >
      <Stack gap="md">
        <Text size="sm" c="dark.7">
          {t('bills.priceChange.bodyIntro')}
        </Text>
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
          <Paper withBorder radius="md" style={{ overflow: 'hidden' }}>
            <Table.ScrollContainer minWidth={900} type="native">
              <Table verticalSpacing="sm">
                <Table.Thead bg="var(--jurnal-color-surface-muted)">
                  <Table.Tr>
                    <Table.Th>{t('bills.priceChange.item')}</Table.Th>
                    <Table.Th ta="right">{t('bills.priceChange.qtyToBill')}</Table.Th>
                    <Table.Th ta="right">
                      <Stack gap={0}>
                        <Text size="sm" fw={600} ta="right">
                          {t('bills.priceChange.oldPrice')}
                        </Text>
                        <Text size="xs" c="dimmed" ta="right">
                          {t('bills.priceChange.oldPriceHint')}
                        </Text>
                      </Stack>
                    </Table.Th>
                    <Table.Th>
                      <Stack gap={0}>
                        <Text size="sm" fw={600}>
                          {t('bills.priceChange.newPrice')}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {t('bills.priceChange.newPriceHint')}
                        </Text>
                      </Stack>
                    </Table.Th>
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
                        </Table.Td>
                        <Table.Td ta="right">{formatQuantity(quantity)}</Table.Td>
                        <Table.Td ta="right" style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {formatAmount(item.oldUnitPrice)}
                        </Table.Td>
                        <Table.Td>
                          <NumberInput
                            aria-label={`${t('bills.priceChange.newPrice')} ${t('bills.priceChange.newPriceHint')} — ${item.description}`}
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
                              errors.itemPrices
                                ? t('bills.priceChange.itemPriceInvalid')
                                : undefined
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
          </Paper>
        )}

        <Paper
          w="100%"
          maw={520}
          ml="auto"
          withBorder
          radius="md"
          p="md"
          bg="var(--jurnal-color-surface-muted)"
        >
          <Stack gap={4} align="flex-end">
            <Text size="sm" fw={600} ta="right">
              {t('bills.priceChange.totalAfterPrice')}
            </Text>
            <Text size="xs" c="dimmed">
              {t('bills.priceChange.includesTax')}
            </Text>
            <Text
              fz={28}
              fw={700}
              c="primary.8"
              ta="right"
              style={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {formatAmount(totalAfterPriceChange, 2)}
            </Text>
          </Stack>
          <Group
            justify="space-between"
            wrap="wrap"
            gap="xs"
            mt="sm"
            pt="sm"
            style={{ borderTop: '1px solid var(--jurnal-color-border-subtle)' }}
          >
            <Text size="sm" c="dimmed" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {t('bills.priceChange.totalBeforePrice')} {formatAmount(totals.before, 2)}
            </Text>
            <Text size="sm" fw={600} c="primary.8" style={{ fontVariantNumeric: 'tabular-nums' }}>
              {totalDifference > 0
                ? t('bills.priceChange.changeIncrease', {
                    amount: formatAmount(totalDifference, 2),
                  })
                : totalDifference < 0
                  ? t('bills.priceChange.changeDecrease', {
                      amount: formatAmount(Math.abs(totalDifference), 2),
                    })
                  : t('bills.priceChange.changeUnchanged')}
            </Text>
          </Group>
        </Paper>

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
        />
        {errors.vendorInvoiceNumber && (
          <Text size="sm" c="red.7">
            {t('bills.priceChange.invoiceNumberTooLong')}
          </Text>
        )}
      </Stack>
    </ModalFrame>
  );
};

import { Fragment } from 'react';
import {
  Divider,
  Group,
  MultiSelect,
  Paper,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Switch,
  Table,
  Text,
  TextInput,
} from '@mantine/core';
import { NumberInput } from '@/components/NumberInput/NumberInput';
import { useTranslation } from '@/i18n';
import { estimateQuote } from '@/module/purchases/domain/quoteEstimate';
import {
  QUOTE_LIMITS,
  safeMinor,
  type QuoteFormErrors,
  type QuoteFormLine,
  type QuoteFormValues,
} from '@/module/purchases/domain/quoteForm';
import { formatQuantity } from '@/module/purchases/presentation/components/shared/format';
import { useTaxOptions } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { formatCurrency } from '@/utils/formatCurrency';

interface QuoteLinesSectionProps {
  values: QuoteFormValues;
  errors: QuoteFormErrors;
  showErrors: boolean;
  /** The price after negotiation is asked for only on a single-vendor procurement. */
  showFinalPrice: boolean;
  onLine: (requestItemId: string, patch: Partial<QuoteFormLine>) => void;
  onChange: <K extends keyof QuoteFormValues>(key: K, value: QuoteFormValues[K]) => void;
}

const MONEY = {
  decimalScale: 2,
  thousandSeparator: '.',
  decimalSeparator: ',',
  hideControls: true,
} as const;

/** Quote prices, item taxes, shipping, discount and the resulting estimate. */
export const QuoteLinesSection = ({
  values,
  errors,
  showErrors,
  showFinalPrice,
  onLine,
  onChange,
}: Readonly<QuoteLinesSectionProps>) => {
  const { t } = useTranslation('purchases');
  const taxes = useTaxOptions();
  const activeTaxes = (taxes.data ?? []).filter((tax) => tax.isActive !== false);
  const taxOption = (tax: (typeof activeTaxes)[number]) => ({
    value: tax.id,
    label: `${tax.name} (${tax.purchaseImpact === 'deduct' ? '−' : '+'}${tax.rate}%${tax.dppNumerator && tax.dppDenominator ? ` × DPP ${tax.dppNumerator}/${tax.dppDenominator}` : ''})`,
  });
  const taxData = [
    {
      group: t('procurement.quote.addTaxes'),
      items: activeTaxes.filter((tax) => tax.purchaseImpact !== 'deduct').map(taxOption),
    },
    {
      group: t('procurement.quote.deductTaxes'),
      items: activeTaxes.filter((tax) => tax.purchaseImpact === 'deduct').map(taxOption),
    },
    {
      group: t('procurement.quote.savedTaxes'),
      items: values.lines
        .flatMap((line) =>
          (line.taxIds ?? (line.taxId ? [line.taxId] : [])).flatMap((id, index) => {
            if (activeTaxes.some((tax) => tax.id === id)) return [];
            const saved = taxes.data?.find((tax) => tax.id === id);
            return [
              { value: id, label: saved ? taxOption(saved).label : (line.taxNames?.[index] ?? id) },
            ];
          })
        )
        .filter(
          (option, index, all) =>
            all.findIndex((candidate) => candidate.value === option.value) === index
        ),
    },
  ];
  const estimate = estimateQuote(
    values,
    Object.fromEntries((taxes.data ?? []).map((tax) => [tax.id, tax]))
  );
  const money = (minor: number) => formatCurrency(minor / 100);
  const percent = values.discountType === 'percentage';
  const columnCount = showFinalPrice ? 5 : 4;

  return (
    <Stack gap="sm">
      <Group justify="space-between" align="center" wrap="wrap" gap="sm">
        <Text size="xs" fw={700} c="dimmed" tt="uppercase">
          {t('procurement.quote.pricesTitle')}
        </Text>
        <Switch
          label={t('procurement.quote.priceIncludesTax')}
          checked={values.isPriceIncludeTax}
          onChange={(event) => onChange('isPriceIncludeTax', event.currentTarget.checked)}
        />
      </Group>

      <Paper withBorder radius="md" p={0} style={{ overflow: 'hidden' }}>
        <Table.ScrollContainer minWidth={showFinalPrice ? 980 : 760}>
          <Table horizontalSpacing="md" verticalSpacing="sm" withRowBorders>
            <Table.Thead bg="gray.0">
              <Table.Tr>
                <Table.Th style={{ width: showFinalPrice ? '28%' : '34%' }}>
                  {t('procurement.detail.item')}
                </Table.Th>
                <Table.Th style={{ width: showFinalPrice ? '18%' : '21%' }}>
                  {t('procurement.quote.unitPrice')}{' '}
                  <Text component="span" c="red" aria-hidden="true">
                    *
                  </Text>
                </Table.Th>
                <Table.Th style={{ width: showFinalPrice ? '25%' : '29%' }}>
                  {t('procurement.quote.tax')}
                </Table.Th>
                {showFinalPrice && (
                  <Table.Th style={{ width: '16%' }}>{t('procurement.quote.finalPrice')}</Table.Th>
                )}
                <Table.Th ta="right" style={{ width: showFinalPrice ? '13%' : '16%' }}>
                  {t('procurement.detail.schedule.col.amount')}
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {values.lines.map((line) => {
                const row = errors.lines[line.requestItemId];
                return (
                  <Fragment key={line.requestItemId}>
                    <Table.Tr style={{ borderBottom: 0 }}>
                      <Table.Td style={{ verticalAlign: 'top' }}>
                        <Text size="sm" fw={600}>
                          {line.label}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {formatQuantity(line.quantity)} {line.unitName}
                        </Text>
                      </Table.Td>
                      <Table.Td style={{ verticalAlign: 'top' }}>
                        <NumberInput
                          withAsterisk
                          radius="md"
                          aria-label={`${t('procurement.quote.unitPrice')} — ${line.label}`}
                          prefix="Rp "
                          min={0}
                          allowNegative={false}
                          {...MONEY}
                          value={line.unitPrice}
                          onChange={(value) =>
                            onLine(line.requestItemId, {
                              unitPrice: value === '' ? '' : Number(value),
                            })
                          }
                          error={
                            showErrors && row?.unitPrice
                              ? t('procurement.quote.error.priceRequired')
                              : undefined
                          }
                        />
                      </Table.Td>
                      <Table.Td style={{ verticalAlign: 'top' }}>
                        <MultiSelect
                          radius="md"
                          searchable
                          aria-label={`${t('procurement.quote.tax')} — ${line.label}`}
                          placeholder={t('procurement.quote.noTax')}
                          data={taxData}
                          value={line.taxIds ?? (line.taxId ? [line.taxId] : [])}
                          onChange={(taxIds) => onLine(line.requestItemId, { taxIds, taxId: '' })}
                        />
                      </Table.Td>
                      {showFinalPrice && (
                        <Table.Td style={{ verticalAlign: 'top' }}>
                          <NumberInput
                            radius="md"
                            aria-label={`${t('procurement.quote.finalPrice')} — ${line.label}`}
                            prefix="Rp "
                            min={0}
                            allowNegative={false}
                            {...MONEY}
                            value={line.finalPrice}
                            onChange={(value) =>
                              onLine(line.requestItemId, {
                                finalPrice: value === '' ? '' : Number(value),
                              })
                            }
                            error={
                              showErrors && row?.finalPrice
                                ? t('procurement.quote.error.negative')
                                : undefined
                            }
                          />
                        </Table.Td>
                      )}
                      <Table.Td ta="right" style={{ verticalAlign: 'top' }}>
                        <Text size="sm" fw={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
                          {money(
                            Math.round(safeMinor(Number(line.unitPrice) || 0) * line.quantity)
                          )}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {formatQuantity(line.quantity)} {line.unitName}
                        </Text>
                      </Table.Td>
                    </Table.Tr>
                    <Table.Tr>
                      <Table.Td colSpan={columnCount} pt={0}>
                        <TextInput
                          radius="md"
                          label={t('procurement.quote.specification')}
                          placeholder={t('procurement.quote.specificationPlaceholder')}
                          value={line.specification}
                          onChange={(event) =>
                            onLine(line.requestItemId, {
                              specification: event.currentTarget.value,
                            })
                          }
                          error={
                            showErrors && row?.specification
                              ? t('procurement.quote.error.specificationTooLong', {
                                  max: QUOTE_LIMITS.specification,
                                })
                              : undefined
                          }
                        />
                      </Table.Td>
                    </Table.Tr>
                  </Fragment>
                );
              })}
            </Table.Tbody>
            <Table.Tfoot>
              <Table.Tr style={{ background: 'var(--mantine-color-gray-0)' }}>
                <Table.Td colSpan={columnCount - 1} fw={600}>
                  {t('procurement.quote.summarySubtotal')}
                </Table.Td>
                <Table.Td ta="right" fw={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
                  {money(estimate.subtotal)}
                </Table.Td>
              </Table.Tr>
            </Table.Tfoot>
          </Table>
        </Table.ScrollContainer>
      </Paper>

      {showErrors && errors.fields.id && (
        <Text size="xs" c="red">
          {t('procurement.quote.error.filesRequired')}
        </Text>
      )}

      <Text size="xs" fw={700} c="dimmed" tt="uppercase" mt="xs">
        {t('procurement.quote.shipping')} &amp; {t('procurement.quote.discount')}
      </Text>
      <Paper withBorder radius="md" p={0} style={{ overflow: 'hidden' }}>
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md" p="md">
          <Stack gap={6}>
            <Text size="sm" fw={500}>
              {t('procurement.quote.shipping')}
            </Text>
            <NumberInput
              radius="md"
              aria-label={t('procurement.quote.shipping')}
              prefix="Rp "
              min={0}
              allowNegative={false}
              {...MONEY}
              value={values.shippingAmount}
              onChange={(value) => onChange('shippingAmount', value === '' ? '' : Number(value))}
              error={
                showErrors && errors.fields.shippingAmount
                  ? t(`procurement.quote.error.${errors.fields.shippingAmount}`)
                  : undefined
              }
            />
            <Text size="xs" c="dimmed" lh={1.4}>
              {t('procurement.quote.shippingHint')}
            </Text>
          </Stack>

          <Stack gap={6}>
            <Text size="sm" fw={500}>
              {t('procurement.quote.discount')}
            </Text>
            <Group align="center" wrap="nowrap" gap="xs">
              <SegmentedControl
                size="sm"
                radius="md"
                aria-label={t('procurement.quote.discount')}
                data={[
                  { value: 'nominal', label: t('procurement.quote.discountModes.nominal') },
                  { value: 'percentage', label: t('procurement.quote.discountModes.percentage') },
                ]}
                value={values.discountType}
                onChange={(mode) => {
                  onChange('discountType', mode === 'percentage' ? 'percentage' : 'nominal');
                  onChange('discountValue', 0);
                }}
              />
              <NumberInput
                radius="md"
                aria-label={t('procurement.quote.discount')}
                style={{ flex: 1 }}
                {...(percent ? { suffix: ' %', decimalScale: 2 } : { prefix: 'Rp ' })}
                min={0}
                max={percent ? 100 : undefined}
                allowNegative={false}
                {...(percent ? { hideControls: true } : MONEY)}
                value={values.discountValue}
                onChange={(value) => onChange('discountValue', value === '' ? '' : Number(value))}
                error={
                  showErrors && errors.fields.discountValue
                    ? t(`procurement.quote.error.${errors.fields.discountValue}`)
                    : undefined
                }
              />
            </Group>
            <Text size="xs" c="dimmed" lh={1.4}>
              {t('procurement.quote.discountHint')}
            </Text>
          </Stack>
        </SimpleGrid>

        <Divider />

        <Stack gap={4} p="md" bg="gray.0">
          <Text size="xs" fw={700} c="dimmed" tt="uppercase" mb={2}>
            {t('procurement.quote.summaryTitle')}
          </Text>
          {[
            ['summarySubtotal', estimate.subtotal],
            ...(estimate.discount > 0 ? [['summaryDiscount', -estimate.discount]] : []),
            [
              'summaryBeforeTax',
              estimate.subtotal - estimate.discount - (values.isPriceIncludeTax ? estimate.tax : 0),
            ],
          ].map(([key, amount]) => (
            <Group key={key as string} justify="space-between">
              <Text size="sm" c="dimmed">
                {t(`procurement.quote.${key}`)}
              </Text>
              <Text size="sm" style={{ fontVariantNumeric: 'tabular-nums' }}>
                {money(amount as number)}
              </Text>
            </Group>
          ))}
          {estimate.taxDetails.map((detail) => (
            <Group key={detail.id} justify="space-between">
              <Text size="sm" c={detail.impact === 'deduct' ? 'red.7' : 'dimmed'}>
                {detail.name}
              </Text>
              <Text
                size="sm"
                c={detail.impact === 'deduct' ? 'red.7' : undefined}
                style={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {detail.amount < 0 ? '−' : '+'}
                {money(Math.abs(detail.amount))}
              </Text>
            </Group>
          ))}
          {estimate.shipping > 0 && (
            <Group justify="space-between">
              <Text size="sm" c="dimmed">
                {t('procurement.quote.summaryShipping')}
              </Text>
              <Text size="sm" style={{ fontVariantNumeric: 'tabular-nums' }}>
                {money(estimate.shipping)}
              </Text>
            </Group>
          )}
          <Group justify="space-between" pt={4}>
            <Text size="sm" fw={700}>
              {t('procurement.quote.summaryTotal')}
            </Text>
            <Text size="sm" fw={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
              {money(estimate.total)}
            </Text>
          </Group>
        </Stack>
      </Paper>
    </Stack>
  );
};

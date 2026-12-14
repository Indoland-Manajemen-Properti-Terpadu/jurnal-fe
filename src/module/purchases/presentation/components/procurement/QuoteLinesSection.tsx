import {
  Group,
  NumberInput,
  MultiSelect,
  Paper,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  TextInput,
} from '@mantine/core';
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

/** The price of each requested item, with tax, the specification offered and the price after negotiation. */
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

  return (
    <Stack gap="md">
      <Group justify="flex-end">
        <Switch
          label={t('procurement.quote.priceIncludesTax')}
          checked={values.isPriceIncludeTax}
          onChange={(event) => onChange('isPriceIncludeTax', event.currentTarget.checked)}
        />
      </Group>
      {values.lines.map((line) => {
        const row = errors.lines[line.requestItemId];
        return (
          <Stack
            key={line.requestItemId}
            gap="xs"
            p="md"
            style={{
              border: '1px solid var(--mantine-color-gray-3)',
              borderRadius: 'var(--mantine-radius-md)',
            }}
          >
            <div>
              <Text size="sm" fw={600}>
                {line.label}
              </Text>
              <Text size="xs" c="dimmed">
                {formatQuantity(line.quantity)} {line.unitName}
              </Text>
            </div>
            <SimpleGrid cols={{ base: 1, sm: showFinalPrice ? 3 : 2 }} spacing="sm">
              <NumberInput
                withAsterisk
                radius="md"
                label={t('procurement.quote.unitPrice')}
                prefix="Rp "
                min={0}
                allowNegative={false}
                {...MONEY}
                value={line.unitPrice}
                onChange={(value) =>
                  onLine(line.requestItemId, { unitPrice: value === '' ? '' : Number(value) })
                }
                error={
                  showErrors && row?.unitPrice
                    ? t('procurement.quote.error.priceRequired')
                    : undefined
                }
              />
              <MultiSelect
                radius="md"
                searchable
                label={t('procurement.quote.tax')}
                placeholder={t('procurement.quote.noTax')}
                data={taxData}
                value={line.taxIds ?? (line.taxId ? [line.taxId] : [])}
                onChange={(taxIds) => onLine(line.requestItemId, { taxIds, taxId: '' })}
              />
              {showFinalPrice && (
                <NumberInput
                  radius="md"
                  label={t('procurement.quote.finalPrice')}
                  description={t('procurement.quote.finalPriceHint')}
                  prefix="Rp "
                  min={0}
                  allowNegative={false}
                  {...MONEY}
                  value={line.finalPrice}
                  onChange={(value) =>
                    onLine(line.requestItemId, { finalPrice: value === '' ? '' : Number(value) })
                  }
                  error={
                    showErrors && row?.finalPrice
                      ? t('procurement.quote.error.negative')
                      : undefined
                  }
                />
              )}
            </SimpleGrid>
            <Group justify="space-between" gap="sm">
              <Text size="sm" c="dimmed">
                {t('procurement.quote.lineAmount')} · {formatQuantity(line.quantity)} ×{' '}
                {formatCurrency(Number(line.unitPrice) || 0)}
              </Text>
              <Text size="sm" fw={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
                {money(Math.round(safeMinor(Number(line.unitPrice) || 0) * line.quantity))}
              </Text>
            </Group>
            <TextInput
              radius="md"
              label={t('procurement.quote.specification')}
              placeholder={t('procurement.quote.specificationPlaceholder')}
              value={line.specification}
              onChange={(event) =>
                onLine(line.requestItemId, { specification: event.currentTarget.value })
              }
              error={
                showErrors && row?.specification
                  ? t('procurement.quote.error.specificationTooLong', {
                      max: QUOTE_LIMITS.specification,
                    })
                  : undefined
              }
            />
          </Stack>
        );
      })}
      <Text size="xs" fw={700} c="dimmed" tt="uppercase">
        {t('procurement.quote.shipping')} &amp; {t('procurement.quote.discount')}
      </Text>
      <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
        <NumberInput
          radius="md"
          label={t('procurement.quote.shipping')}
          description={t('procurement.quote.shippingHint')}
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
        <Stack gap={6}>
          <Group justify="space-between" align="flex-end" wrap="nowrap">
            <Text size="sm" fw={500}>
              {t('procurement.quote.discount')}
            </Text>
            <SegmentedControl
              size="xs"
              radius="md"
              aria-label={t('procurement.quote.discountMode')}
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
          </Group>
          <NumberInput
            radius="md"
            aria-label={t('procurement.quote.discount')}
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
        </Stack>
      </SimpleGrid>
      <Paper withBorder radius="md" p="md" bg="gray.0">
        <Text size="xs" fw={700} c="dimmed" tt="uppercase" mb={6}>
          {t('procurement.quote.summaryTitle')}
        </Text>
        <Stack gap={4}>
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
              <Text size="sm">{money(amount as number)}</Text>
            </Group>
          ))}
          {estimate.taxDetails.map((detail) => (
            <Group key={detail.id} justify="space-between">
              <Text size="sm" c={detail.impact === 'deduct' ? 'red.7' : 'dimmed'}>
                {detail.name}
              </Text>
              <Text size="sm" c={detail.impact === 'deduct' ? 'red.7' : undefined}>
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
              <Text size="sm">{money(estimate.shipping)}</Text>
            </Group>
          )}
          <Group justify="space-between" pt={4}>
            <Text size="sm" fw={700}>
              {t('procurement.quote.summaryTotal')}
            </Text>
            <Text size="sm" fw={700}>
              {money(estimate.total)}
            </Text>
          </Group>
        </Stack>
        <Text size="xs" c="dimmed" mt={6}>
          {t('procurement.quote.summaryNote')}
        </Text>
      </Paper>
    </Stack>
  );
};

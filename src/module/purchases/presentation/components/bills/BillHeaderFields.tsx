import { Grid, Select, TextInput } from '@mantine/core';
import { IconCalendar } from '@tabler/icons-react';
import { NumberInput } from '@/components/NumberInput/NumberInput';
import { useTranslation } from '@/i18n';
import type {
  BillFormErrors,
  BillFormValues,
  AdjustmentKind,
} from '@/module/purchases/domain/billForm';
import type { BillSource } from '@/module/purchases/domain/purchaseDocuments';
import { DateField } from '@/module/purchases/presentation/components/requests/DateField';
import { formatDay } from '@/module/purchases/presentation/components/shared/format';

interface BillHeaderFieldsProps {
  source: BillSource;
  hasItemTaxes?: boolean;
  values: BillFormValues;
  errors: BillFormErrors;
  showErrors: boolean;
  /** The date supplied by the preview or derived from the selected payment term. */
  calculatedDueDate?: string;
  onChange: <K extends keyof BillFormValues>(key: K, value: BillFormValues[K]) => void;
}

const MONEY = {
  decimalScale: 2,
  thousandSeparator: '.',
  decimalSeparator: ',',
  hideControls: true,
} as const;
const KINDS: AdjustmentKind[] = ['none', 'percentage', 'nominal'];

export const BillHeaderFields = ({
  source,
  hasItemTaxes = false,
  values,
  errors,
  showErrors,
  calculatedDueDate,
  onChange,
}: Readonly<BillHeaderFieldsProps>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const isManual = source === 'MANUAL';
  const error = (key: keyof BillFormValues) =>
    showErrors && errors.fields[key] ? t(`bills.form.error.${errors.fields[key]}`) : undefined;

  const kindData = KINDS.map((kind) => ({
    value: kind,
    label: t(`bills.form.kind.${kind}`),
  }));
  const adjustment = (
    kindKey: 'discountKind' | 'withholdingKind',
    valueKey: 'discountValue' | 'withholdingValue',
    label: string
  ) => {
    const kind = values[kindKey];
    return (
      <>
        <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
          <Select
            radius="md"
            allowDeselect={false}
            aria-label={t('bills.form.adjustmentKind', { label })}
            label={t('bills.form.adjustmentKind', { label })}
            data={kindData}
            value={kind}
            onChange={(value) => value && onChange(kindKey, value as AdjustmentKind)}
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12, sm: 6, md: 3 }}>
          <NumberInput
            radius="md"
            label={label}
            {...MONEY}
            thousandSeparator={kind === 'percentage' ? undefined : MONEY.thousandSeparator}
            min={0}
            allowNegative={false}
            disabled={kind === 'none'}
            placeholder={kind === 'none' ? '-' : undefined}
            prefix={kind === 'nominal' ? 'Rp ' : undefined}
            suffix={kind === 'percentage' ? ' %' : undefined}
            value={kind === 'none' ? '' : values[valueKey]}
            onChange={(value) => onChange(valueKey, value === '' ? '' : Number(value))}
            error={error(valueKey)}
          />
        </Grid.Col>
      </>
    );
  };
  const withholding = values.withholdingKind !== 'none';

  return (
    <Grid gutter="md">
      <Grid.Col span={{ base: 12, md: 4 }}>
        <TextInput
          radius="md"
          withAsterisk
          label={t('bills.form.vendorInvoiceNumber')}
          placeholder={t('bills.form.vendorInvoiceNumberPlaceholder')}
          value={values.vendorInvoiceNumber}
          onChange={(event) => onChange('vendorInvoiceNumber', event.currentTarget.value)}
        />
      </Grid.Col>
      <Grid.Col span={{ base: 12, md: 4 }}>
        <DateField
          withAsterisk
          label={t('bills.form.date')}
          value={values.date}
          onChange={(value) => onChange('date', value)}
          error={error('date')}
        />
      </Grid.Col>
      <Grid.Col span={{ base: 12, md: 4 }}>
        {isManual ? (
          <DateField
            clearable
            label={t('bills.form.dueDate')}
            value={values.dueDate}
            minDate={values.date || undefined}
            onChange={(value) => onChange('dueDate', value)}
            error={error('dueDate')}
          />
        ) : (
          <TextInput
            label={t('bills.form.dueDate')}
            value={
              calculatedDueDate
                ? formatDay(calculatedDueDate, currentLanguage)
                : t('bills.form.dueDateFromTermEmpty')
            }
            readOnly
            leftSection={<IconCalendar size={16} />}
            radius="md"
            aria-label={t('bills.form.dueDate')}
          />
        )}
      </Grid.Col>
      {isManual &&
        values.discountKind !== 'none' &&
        adjustment('discountKind', 'discountValue', t('bills.form.discount'))}
      {!hasItemTaxes &&
        (values.withholdingKind === 'nominal' ? (
          adjustment('withholdingKind', 'withholdingValue', t('bills.form.withholding'))
        ) : (
          <Grid.Col span={{ base: 12, md: 6 }}>
            <NumberInput
              radius="md"
              label={t('bills.form.withholding')}
              suffix=" %"
              min={0}
              max={100}
              allowNegative={false}
              decimalScale={2}
              value={withholding ? values.withholdingValue : 0}
              onChange={(value) => {
                const percentage = value === '' ? 0 : Number(value);
                onChange('withholdingKind', percentage > 0 ? 'percentage' : 'none');
                onChange('withholdingValue', percentage > 0 ? percentage : '');
              }}
              error={error('withholdingValue')}
            />
          </Grid.Col>
        ))}
      <Grid.Col span={{ base: 12, md: 6 }}>
        <TextInput
          radius="md"
          label={t('bills.form.taxInvoiceNumber')}
          placeholder={t('bills.form.taxInvoiceNumberPlaceholder')}
          value={values.taxInvoiceNumber}
          onChange={(event) => onChange('taxInvoiceNumber', event.currentTarget.value)}
        />
      </Grid.Col>
      <Grid.Col span={{ base: 12, md: 6 }}>
        <NumberInput
          radius="md"
          label={t('bills.form.vendorInvoiceTotal')}
          description={t('bills.form.vendorInvoiceTotalReceiptHint')}
          prefix="Rp "
          min={0}
          allowNegative={false}
          {...MONEY}
          value={values.vendorInvoiceTotal}
          onChange={(value) => onChange('vendorInvoiceTotal', value === '' ? '' : Number(value))}
          error={error('vendorInvoiceTotal')}
        />
      </Grid.Col>
    </Grid>
  );
};

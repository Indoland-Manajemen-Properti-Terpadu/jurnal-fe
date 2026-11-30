import {
  Accordion,
  Grid,
  MultiSelect,
  NumberInput,
  Select,
  TextInput,
  Textarea,
} from '@mantine/core';
import { IconCalendar } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type {
  BillFormErrors,
  BillFormValues,
  AdjustmentKind,
} from '@/module/purchases/domain/billForm';
import type { BillSource } from '@/module/purchases/domain/purchaseDocuments';
import { DateField } from '@/module/purchases/presentation/components/requests/DateField';
import { useTagOptions } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { formatDay } from '@/module/purchases/presentation/components/shared/format';

interface BillHeaderFieldsProps {
  source: BillSource;
  values: BillFormValues;
  errors: BillFormErrors;
  showErrors: boolean;
  /** The due date the service works out from the payment term, shown as the hint. */
  dueHint?: string;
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
  values,
  errors,
  showErrors,
  dueHint,
  calculatedDueDate,
  onChange,
}: Readonly<BillHeaderFieldsProps>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const isManual = source === 'MANUAL';
  const tags = useTagOptions();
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
            description={dueHint ?? t('bills.form.dueDateHint')}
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
      {isManual && adjustment('discountKind', 'discountValue', t('bills.form.discount'))}
      {adjustment('withholdingKind', 'withholdingValue', t('bills.form.withholding'))}
      <Grid.Col span={{ base: 12, md: 6 }}>
        <TextInput
          radius="md"
          label={t('bills.form.taxInvoiceNumber')}
          placeholder={t('bills.form.taxInvoiceNumberPlaceholder')}
          value={values.taxInvoiceNumber}
          onChange={(event) => onChange('taxInvoiceNumber', event.currentTarget.value)}
        />
      </Grid.Col>
      {isManual && (
        <Grid.Col span={{ base: 12, md: 6 }}>
          <NumberInput
            radius="md"
            label={t('bills.form.vendorInvoiceTotal')}
            description={t('bills.form.vendorInvoiceTotalManualHint')}
            prefix="Rp "
            min={0}
            allowNegative={false}
            {...MONEY}
            value={values.vendorInvoiceTotal}
            onChange={(value) => onChange('vendorInvoiceTotal', value === '' ? '' : Number(value))}
            error={error('vendorInvoiceTotal')}
          />
        </Grid.Col>
      )}
      <Grid.Col span={12}>
        <Accordion variant="contained" radius="md">
          <Accordion.Item value="additional">
            <Accordion.Control>{t('bills.form.additionalDetails')}</Accordion.Control>
            <Accordion.Panel>
              <Grid gutter="md">
                {withholding && (
                  <Grid.Col span={{ base: 12, md: 6 }}>
                    <TextInput
                      radius="md"
                      label={t('bills.form.withholdingCode')}
                      placeholder={t('bills.form.withholdingCodePlaceholder')}
                      value={values.withholdingTaxCode}
                      onChange={(event) =>
                        onChange('withholdingTaxCode', event.currentTarget.value)
                      }
                    />
                  </Grid.Col>
                )}
                <Grid.Col span={{ base: 12, md: 6 }}>
                  <MultiSelect
                    searchable
                    clearable
                    radius="md"
                    label={t('bills.form.tags')}
                    placeholder={t('bills.form.tagsPlaceholder')}
                    nothingFoundMessage={t('bills.form.noTags')}
                    data={(tags.data ?? []).map((tag) => ({ value: tag.id, label: tag.name }))}
                    value={values.tagIds}
                    onChange={(value) => onChange('tagIds', value)}
                  />
                </Grid.Col>
                <Grid.Col span={12}>
                  <Textarea
                    radius="md"
                    autosize
                    minRows={2}
                    label={t('common.memo')}
                    value={values.memo}
                    onChange={(event) => onChange('memo', event.currentTarget.value)}
                  />
                </Grid.Col>
              </Grid>
            </Accordion.Panel>
          </Accordion.Item>
        </Accordion>
      </Grid.Col>
    </Grid>
  );
};

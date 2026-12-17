import { Grid, Select, Stack, TagsInput, TextInput, Textarea } from '@mantine/core';
import { IconCalendar } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { CustomerPicker } from '../shared/CustomerPicker';
import { SaleTagField } from '../shared/SaleTagField';
import { OrderSourceSelect } from './OrderSourceSelect';
import type { SaleFormApi } from '../../hooks/useSaleForm';

interface StepGeneralProps {
  api: SaleFormApi;
  /** An invoice can be started from an order only when it is created, never when a draft is edited. */
  canLinkOrder?: boolean;
}

export function StepGeneral({ api, canLinkOrder = false }: Readonly<StepGeneralProps>) {
  const { t } = useTranslation('sales');
  const { form } = api;

  return (
    <Stack gap="md">
      <Grid gutter="md">
        <Grid.Col span={{ base: 12, sm: 6 }}>
          <CustomerPicker
            label={t('form.general.customer')}
            placeholder={t('form.general.customerPlaceholder')}
            withAsterisk
            value={form.values.customer || null}
            onChange={api.changeCustomer}
            onResolved={api.setCustomer}
            error={form.errors.customer}
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12, sm: 6 }}>
          <TextInput
            label={t('form.general.invoiceNumber')}
            placeholder={t('form.general.invoiceNumberPlaceholder')}
            {...form.getInputProps('transactionNumber')}
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12, sm: 6 }}>
          <TextInput
            type="date"
            label={t('form.general.transactionDate')}
            leftSection={<IconCalendar size={16} />}
            withAsterisk
            value={form.values.transactionDate}
            onChange={(event) => api.changeTransactionDate(event.currentTarget.value)}
            error={form.errors.transactionDate}
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12, sm: 6 }}>
          <Select
            label={t('form.general.paymentTerm')}
            placeholder={t('form.general.paymentTermPlaceholder')}
            description={t('form.general.paymentTermHint')}
            inputWrapperOrder={['label', 'input', 'description', 'error']}
            data={api.termOptions}
            searchable
            clearable
            value={form.values.paymentTerm}
            onChange={api.changeTerm}
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12, sm: 6 }}>
          <TextInput
            type="date"
            label={t('form.general.dueDate')}
            leftSection={<IconCalendar size={16} />}
            withAsterisk
            min={form.values.transactionDate || undefined}
            {...form.getInputProps('dueDate')}
          />
        </Grid.Col>
        <Grid.Col span={{ base: 12, sm: 6 }}>
          <TextInput
            label={t('form.general.customerRef')}
            placeholder={t('form.general.customerRefPlaceholder')}
            {...form.getInputProps('customerRefNumber')}
          />
        </Grid.Col>
      </Grid>

      {canLinkOrder && (
        <OrderSourceSelect
          customerId={form.values.customer}
          value={form.values.saleOrder ?? ''}
          onPick={api.pickOrder}
        />
      )}

      <Textarea
        label={t('form.general.billingAddress')}
        placeholder={t('form.general.billingAddressPlaceholder')}
        minRows={2}
        autosize
        {...form.getInputProps('billingAddress')}
      />
      <TagsInput
        label={t('form.general.emails')}
        placeholder={t('form.general.emailsPlaceholder')}
        description={t('form.general.emailsHint')}
        inputWrapperOrder={['label', 'input', 'description', 'error']}
        {...form.getInputProps('emails')}
      />
      <SaleTagField
        label={t('form.general.tags')}
        placeholder={t('form.general.tagsPlaceholder')}
        value={form.values.tags}
        onChange={(value) => form.setFieldValue('tags', value)}
      />
    </Stack>
  );
}

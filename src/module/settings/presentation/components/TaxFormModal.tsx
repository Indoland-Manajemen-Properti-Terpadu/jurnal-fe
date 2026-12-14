import {
  Button,
  Divider,
  Grid,
  Group,
  Modal,
  NumberInput,
  Radio,
  Select,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
} from '@mantine/core';
import type { UseFormReturnType } from '@mantine/form';
import { IconPercentage } from '@tabler/icons-react';
import {
  validateTaxName,
  validateTaxRate,
  validateTaxType,
  type TaxFormValues,
} from '@/module/settings/domain/settingRules';
import { useTranslation } from '@/i18n';

interface TaxFormModalProps {
  opened: boolean;
  onClose: () => void;
  editing: boolean;
  loading: boolean;
  form: UseFormReturnType<TaxFormValues>;
  salesAccounts: Array<{ value: string; label: string }>;
  purchaseAccounts: Array<{ value: string; label: string }>;
  onSubmit: (values: TaxFormValues) => Promise<void>;
}

export default function TaxFormModal({
  opened,
  onClose,
  editing,
  loading,
  form,
  salesAccounts,
  purchaseAccounts,
  onSubmit,
}: Readonly<TaxFormModalProps>) {
  const { t: st } = useTranslation('settings');
  const canSave =
    !validateTaxName(form.values.name) &&
    !validateTaxRate(form.values.rate) &&
    !validateTaxType(form.values.taxType) &&
    (form.values.dppMode !== 'other' ||
      (Number(form.values.dppNumerator) > 0 && Number(form.values.dppDenominator) > 0));

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={
        <Group gap="xs">
          <ThemeIcon size={28} radius="md" color="blue" variant="light">
            <IconPercentage size={16} />
          </ThemeIcon>
          <div>
            <Text fw={700} c="dark.8">
              {editing ? st('tax.modalEdit') : st('tax.modalAdd')}
            </Text>
            <Text size="xs" c="dimmed">
              {st('tax.modalDescription')}
            </Text>
          </div>
        </Group>
      }
      radius="md"
      size="lg"
    >
      <form onSubmit={form.onSubmit(onSubmit)}>
        <Stack gap="md">
          <Grid gutter="sm">
            <Grid.Col span={8}>
              <TextInput
                label={st('tax.colName')}
                required
                {...form.getInputProps('name')}
                placeholder={st('tax.namePlaceholder')}
              />
            </Grid.Col>
            <Grid.Col span={4}>
              <NumberInput
                label={st('tax.colRate')}
                min={0}
                max={100}
                decimalScale={2}
                required
                rightSection={
                  <Text size="sm" c="dimmed">
                    %
                  </Text>
                }
                {...form.getInputProps('rate')}
                placeholder={st('tax.ratePlaceholder')}
              />
            </Grid.Col>
          </Grid>

          <Radio.Group
            label={st('tax.impactLabel')}
            value={form.values.taxType === 'other' ? 'deduct' : 'add'}
            onChange={(value) =>
              form.setFieldValue('taxType', value === 'deduct' ? 'other' : 'ppn')
            }
            error={form.errors.taxType}
          >
            <Group mt="xs">
              <Radio value="add" label={st('tax.impactAdd')} />
              <Radio value="deduct" label={st('tax.impactDeduct')} />
            </Group>
          </Radio.Group>

          <Radio.Group
            label={st('tax.dppLabel')}
            value={form.values.dppMode}
            onChange={(value) => form.setFieldValue('dppMode', value as TaxFormValues['dppMode'])}
          >
            <Group mt="xs">
              <Radio value="full" label={st('tax.dppFull')} />
              <Radio value="other" label={st('tax.dppOther')} />
            </Group>
          </Radio.Group>
          {form.values.dppMode === 'other' && (
            <Stack gap={4}>
              <Group gap="xs" wrap="nowrap">
                <NumberInput
                  aria-label={st('tax.dppNumerator')}
                  min={0.01}
                  flex={1}
                  {...form.getInputProps('dppNumerator')}
                />
                <Text>/</Text>
                <NumberInput
                  aria-label={st('tax.dppDenominator')}
                  min={0.01}
                  flex={1}
                  {...form.getInputProps('dppDenominator')}
                />
              </Group>
              <Text size="xs" c="dimmed">
                {st('tax.dppHint', {
                  numerator: form.values.dppNumerator ?? '',
                  denominator: form.values.dppDenominator ?? '',
                })}
              </Text>
            </Stack>
          )}

          <Select
            label={st('tax.salesAccountGenericLabel')}
            placeholder={st('tax.salesAccountGenericPlaceholder')}
            data={salesAccounts}
            searchable
            clearable
            {...form.getInputProps('salesAccount')}
          />

          <Select
            label={st('tax.purchaseAccountGenericLabel')}
            placeholder={st(
              form.values.taxType === 'other'
                ? 'tax.withholdingPurchaseAccountPlaceholder'
                : form.values.taxType === 'ppn'
                  ? 'tax.purchaseAccountPlaceholder'
                  : 'tax.purchaseAccountGenericPlaceholder'
            )}
            data={purchaseAccounts}
            searchable
            clearable
            {...form.getInputProps('purchaseAccount')}
          />

          <Divider />

          <Group justify="flex-end" gap="xs">
            <Button variant="default" onClick={onClose}>
              {st('common.cancel')}
            </Button>
            <Button type="submit" color="primary" loading={loading} disabled={!canSave}>
              {editing ? st('common.saveChanges') : st('tax.create')}
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  );
}

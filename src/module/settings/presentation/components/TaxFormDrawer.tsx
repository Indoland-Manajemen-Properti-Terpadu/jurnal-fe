import {
  Box,
  Button,
  Drawer,
  Grid,
  Group,
  Radio,
  Select,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import type { UseFormReturnType } from '@mantine/form';
import { NumberInput } from '@/components/NumberInput/NumberInput';
import { useTranslation } from '@/i18n';
import {
  validateTaxName,
  validateTaxRate,
  validateTaxType,
  type TaxFormValues,
} from '@/module/settings/domain/settingRules';
import drawerStyles from '@/components/FixedDrawer/FixedDrawer.module.css';

interface TaxFormDrawerProps {
  opened: boolean;
  onClose: () => void;
  editing: boolean;
  loading: boolean;
  form: UseFormReturnType<TaxFormValues>;
  salesAccounts: Array<{ value: string; label: string }>;
  purchaseAccounts: Array<{ value: string; label: string }>;
  onSubmit: (values: TaxFormValues) => Promise<void>;
}

export default function TaxFormDrawer({
  opened,
  onClose,
  editing,
  loading,
  form,
  salesAccounts,
  purchaseAccounts,
  onSubmit,
}: Readonly<TaxFormDrawerProps>) {
  const { t: st } = useTranslation('settings');
  const canSave =
    !validateTaxName(form.values.name) &&
    !validateTaxRate(form.values.rate) &&
    !validateTaxType(form.values.taxType) &&
    (form.values.dppMode !== 'other' ||
      (Number(form.values.dppNumerator) > 0 && Number(form.values.dppDenominator) > 0));

  return (
    <Drawer
      position="right"
      opened={opened}
      onClose={onClose}
      title={
        <Text fw={700} size="lg" c="dark.8">
          {editing ? st('tax.modalEdit') : st('tax.modalAdd')}
        </Text>
      }
      size="lg"
      classNames={{ header: drawerStyles.header }}
      styles={{
        content: { display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: 0 },
        header: {
          flexShrink: 0,
          position: 'relative',
          zIndex: 2,
          background: 'var(--mantine-color-white)',
        },
        body: { flex: 1, minHeight: 0, overflow: 'visible', padding: 0 },
      }}
    >
      <form
        onSubmit={form.onSubmit(onSubmit)}
        style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}
      >
        <Box p="lg" style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
          <Stack gap="lg">
            <Grid gutter="md">
              <Grid.Col span={{ base: 12, sm: 8 }}>
                <TextInput
                  label={st('tax.colName')}
                  required
                  {...form.getInputProps('name')}
                  placeholder={st('tax.namePlaceholder')}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 4 }}>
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
              <Group mt="xs" gap="lg">
                <Radio value="add" label={st('tax.impactAdd')} />
                <Radio value="deduct" label={st('tax.impactDeduct')} />
              </Group>
            </Radio.Group>

            <Radio.Group
              label={st('tax.dppLabel')}
              value={form.values.dppMode}
              onChange={(value) => form.setFieldValue('dppMode', value as TaxFormValues['dppMode'])}
            >
              <Group mt="xs" gap="lg">
                <Radio value="full" label={st('tax.dppFull')} />
                <Radio value="other" label={st('tax.dppOther')} />
              </Group>
            </Radio.Group>

            {form.values.dppMode === 'other' && (
              <Stack gap="xs">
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
          </Stack>
        </Box>

        <Group
          justify="flex-end"
          gap="xs"
          p="md"
          className={drawerStyles.footer}
          style={{ flexShrink: 0, background: 'var(--mantine-color-white)' }}
        >
          <Button variant="default" onClick={onClose} disabled={loading}>
            {st('common.cancel')}
          </Button>
          <Button type="submit" color="primary" loading={loading} disabled={!canSave || loading}>
            {editing ? st('common.saveChanges') : st('tax.create')}
          </Button>
        </Group>
      </form>
    </Drawer>
  );
}

import {
  Box,
  Button,
  Drawer,
  Grid,
  Group,
  NumberInput,
  Select,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import type { UseFormReturnType } from '@mantine/form';
import { useTranslation } from '@/i18n';
import {
  validateTaxName,
  validateTaxRate,
  type TaxFormValues,
} from '@/module/settings/domain/settingRules';
import drawerStyles from '@/components/FixedDrawer/FixedDrawer.module.css';

export type TaxFormState = Omit<TaxFormValues, 'rate'> & { rate: number | string };

export function TaxFormDrawer({
  opened,
  onClose,
  isEditing,
  form,
  onSubmit,
  isPending,
  salesAccounts,
  purchaseAccounts,
}: Readonly<{
  opened: boolean;
  onClose: () => void;
  isEditing: boolean;
  form: UseFormReturnType<TaxFormState>;
  onSubmit: (values: TaxFormState) => void | Promise<void>;
  isPending: boolean;
  salesAccounts: Array<{ value: string; label: string; disabled?: boolean }>;
  purchaseAccounts: Array<{ value: string; label: string; disabled?: boolean }>;
}>) {
  const { t: st } = useTranslation('settings');
  const parsedRate =
    form.values.rate === '' || !String(form.values.rate).trim()
      ? undefined
      : Number(form.values.rate);
  const canSubmit =
    !validateTaxName(form.values.name) &&
    Number.isFinite(parsedRate) &&
    !validateTaxRate(parsedRate);

  return (
    <Drawer
      position="right"
      opened={opened}
      onClose={onClose}
      title={
        <Text fw={700} size="lg" c="dark.8">
          {isEditing ? st('tax.modalEdit') : st('tax.modalAdd')}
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
                  placeholder={st('tax.namePlaceholder')}
                  required
                  {...form.getInputProps('name')}
                />
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 4 }}>
                <NumberInput
                  label={st('tax.colRate')}
                  placeholder="11"
                  min={0}
                  max={100}
                  decimalScale={2}
                  required
                  {...form.getInputProps('rate')}
                  onChange={(value) => form.setFieldValue('rate', value)}
                />
              </Grid.Col>
            </Grid>

            <Select
              label={st('tax.salesAccountLabel')}
              placeholder={st('tax.salesAccountPlaceholder')}
              description={st('tax.salesAccountHint')}
              data={salesAccounts}
              searchable
              clearable
              {...form.getInputProps('salesAccount')}
              onChange={(value) => form.setFieldValue('salesAccount', value)}
            />

            <Select
              label={st('tax.purchaseAccountLabel')}
              placeholder={st('tax.purchaseAccountPlaceholder')}
              description={st('tax.purchaseAccountHint')}
              data={purchaseAccounts}
              searchable
              clearable
              {...form.getInputProps('purchaseAccount')}
              onChange={(value) => form.setFieldValue('purchaseAccount', value)}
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
          <Button variant="default" onClick={onClose} disabled={isPending}>
            {st('common.cancel')}
          </Button>
          <Button
            type="submit"
            color="primary"
            loading={isPending}
            disabled={!canSubmit || isPending}
          >
            {isEditing ? st('common.saveChanges') : st('tax.create')}
          </Button>
        </Group>
      </form>
    </Drawer>
  );
}

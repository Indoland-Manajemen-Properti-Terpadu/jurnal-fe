import {
  Alert,
  Box,
  Button,
  Grid,
  Group,
  Drawer,
  Select,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import { IconBuildingBank, IconInfoCircle, IconReceipt2 } from '@tabler/icons-react';
import { NumberInput } from '@/components/NumberInput/NumberInput';
import { useTranslation } from '@/i18n';
import type { UseFormReturnType } from '@mantine/form';
import {
  validateAdminFee,
  validateFeeAccount,
  validatePaymentMethodName,
} from '@/module/settings/domain/settingRules';
import drawerStyles from '@/components/FixedDrawer/FixedDrawer.module.css';

export type PaymentMethodFormValues = {
  name: string;
  adminFee: number;
  defaultAccount: string | null;
  feeAccount: string | null;
};

interface PaymentMethodFormModalProps {
  opened: boolean;
  onClose: () => void;
  isEditing: boolean;
  form: UseFormReturnType<PaymentMethodFormValues>;
  onSubmit: (values: PaymentMethodFormValues) => void | Promise<void>;
  isPending: boolean;
  defaultAccounts: Array<{ value: string; label: string }>;
  feeAccounts: Array<{ value: string; label: string }>;
  isAccountsLoading: boolean;
}

export function PaymentMethodFormModal({
  opened,
  onClose,
  isEditing,
  form,
  onSubmit,
  isPending,
  defaultAccounts,
  feeAccounts,
  isAccountsLoading,
}: PaymentMethodFormModalProps) {
  const { t: st } = useTranslation('settings');
  const isFeeRequired = form.values.adminFee > 0;
  const canSubmit =
    !validatePaymentMethodName(form.values.name) &&
    !validateAdminFee(form.values.adminFee) &&
    !validateFeeAccount(form.values.adminFee, form.values.feeAccount);

  return (
    <Drawer
      position="right"
      opened={opened}
      onClose={onClose}
      title={
        <Text fw={700} size="lg" c="dark.8">
          {isEditing ? st('paymentMethod.modalEdit') : st('paymentMethod.modalAdd')}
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
            <TextInput
              label={st('paymentMethod.colName')}
              placeholder={st('paymentMethod.namePlaceholder')}
              required
              {...form.getInputProps('name')}
            />

            <Select
              label={st('paymentMethod.defaultAccount')}
              placeholder={st('paymentMethod.defaultAccountPlaceholder')}
              description={st('paymentMethod.defaultAccountHint')}
              data={defaultAccounts}
              searchable
              clearable
              disabled={isAccountsLoading}
              leftSection={<IconBuildingBank size={16} />}
              {...form.getInputProps('defaultAccount')}
              onChange={(value) => form.setFieldValue('defaultAccount', value)}
            />

            <Grid gutter="md">
              <Grid.Col span={{ base: 12, sm: 5 }}>
                <NumberInput
                  label={st('paymentMethod.feeLabel')}
                  description={st('paymentMethod.feeHint')}
                  placeholder="0"
                  thousandSeparator="."
                  decimalSeparator=","
                  min={0}
                  required
                  {...form.getInputProps('adminFee')}
                  onChange={(value) => {
                    const adminFee = typeof value === 'number' ? value : Number(value) || 0;
                    form.setFieldValue('adminFee', adminFee);
                    if (adminFee === 0) form.setFieldValue('feeAccount', null);
                  }}
                />
              </Grid.Col>

              <Grid.Col span={{ base: 12, sm: 7 }}>
                <Select
                  label={st('paymentMethod.feeAccountLabel')}
                  placeholder={
                    isFeeRequired
                      ? st('paymentMethod.feeAccountRequiredPlaceholder')
                      : st('paymentMethod.feeAccountOptionalPlaceholder')
                  }
                  description={
                    isFeeRequired
                      ? st('paymentMethod.feeAccountRequiredHint')
                      : st('paymentMethod.feeAccountOptionalHint')
                  }
                  data={feeAccounts}
                  searchable
                  clearable
                  disabled={isAccountsLoading}
                  required={isFeeRequired}
                  leftSection={<IconReceipt2 size={16} />}
                  {...form.getInputProps('feeAccount')}
                  onChange={(value) => form.setFieldValue('feeAccount', value)}
                />
              </Grid.Col>
            </Grid>

            {isFeeRequired && (
              <Alert icon={<IconInfoCircle size={16} />} color="blue" radius="md" py="xs">
                <Text size="xs">
                  {st('paymentMethod.feeNoticeBefore')}{' '}
                  <strong>Rp {form.values.adminFee.toLocaleString('id-ID')}</strong>{' '}
                  {st('paymentMethod.feeNoticeAfter')}
                </Text>
              </Alert>
            )}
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
            {isEditing ? st('common.saveChanges') : st('paymentMethod.create')}
          </Button>
        </Group>
      </form>
    </Drawer>
  );
}

export default PaymentMethodFormModal;

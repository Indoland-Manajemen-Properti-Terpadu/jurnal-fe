import {
  Alert,
  Button,
  Box,
  Grid,
  Group,
  Drawer,
  Paper,
  Select,
  Stack,
  Switch,
  Text,
  TextInput,
} from '@mantine/core';
import { IconInfoCircle } from '@tabler/icons-react';
import { NumberInput } from '@/components/NumberInput/NumberInput';
import type { NumberFormatType } from '@/module/settings/domain/settingTypes';

import {
  formatExample,
  groupNumberFormatTypes,
  numberFormatTypeHint,
  type NumberFormatTypeInfo,
} from '@/module/settings/domain/numberFormatTypes';
import { useTranslation } from '@/i18n';
import type { UseFormReturnType } from '@mantine/form';
import {
  validateNumberFormatPrefix,
  validateStartNumber,
} from '@/module/settings/domain/settingRules';
import drawerStyles from '@/components/FixedDrawer/FixedDrawer.module.css';

export type NumberFormatFormValues = {
  type: NumberFormatType;
  prefix: string;
  suffix: string;
  startNumber: number;
  status: 'active' | 'inactive';
};

interface NumberFormatFormModalProps {
  opened: boolean;
  onClose: () => void;
  isEditing: boolean;
  form: UseFormReturnType<NumberFormatFormValues>;
  onSubmit: (values: NumberFormatFormValues) => void | Promise<void>;
  isPending: boolean;
  /** The document types the service can number, with their default number. */
  types: NumberFormatTypeInfo[];
}

export function NumberFormatFormModal({
  opened,
  onClose,
  isEditing,
  form,
  onSubmit,
  isPending,
  types,
}: NumberFormatFormModalProps) {
  const { t: st } = useTranslation('settings');
  const chosen = types.find((entry) => entry.type === form.values.type);
  const hint = chosen ? numberFormatTypeHint(chosen) : null;
  const canSubmit =
    (isEditing || Boolean(form.values.type)) &&
    !validateNumberFormatPrefix(form.values.prefix) &&
    !validateStartNumber(form.values.startNumber);

  return (
    <Drawer
      position="right"
      opened={opened}
      onClose={onClose}
      title={
        <Text fw={700} size="lg" c="dark.8">
          {isEditing ? st('numberFormat.modalEdit') : st('numberFormat.modalAdd')}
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
            <Select
              label={st('numberFormat.docType')}
              placeholder={st('numberFormat.docTypePlaceholder')}
              data={groupNumberFormatTypes(types)}
              searchable
              disabled={Boolean(isEditing)}
              required
              {...form.getInputProps('type')}
            />
            {hint && (
              <Alert color="blue" variant="light" radius="md" icon={<IconInfoCircle size={16} />}>
                <Stack gap={2}>
                  {hint.kind === 'required' && (
                    <Text size="sm">{st('numberFormat.hintRequired')}</Text>
                  )}
                  {hint.kind === 'default' && (
                    <Text size="sm">
                      {st('numberFormat.hintDefault', { example: hint.example })}{' '}
                      {hint.restartsEvery && st(`numberFormat.restarts.${hint.restartsEvery}`)}
                    </Text>
                  )}
                  {hint.kind === 'active' && (
                    <Text size="sm">{st('numberFormat.hintActive', { next: hint.next })}</Text>
                  )}
                </Stack>
              </Alert>
            )}

            <Grid gutter="md">
              <Grid.Col span={8}>
                <TextInput
                  label={st('numberFormat.prefix')}
                  placeholder={st('numberFormat.prefixPlaceholder')}
                  required
                  {...form.getInputProps('prefix')}
                />
              </Grid.Col>
              <Grid.Col span={4}>
                <TextInput
                  label={st('numberFormat.suffix')}
                  placeholder={st('common.optional')}
                  {...form.getInputProps('suffix')}
                />
              </Grid.Col>
            </Grid>

            <NumberInput
              label={st('numberFormat.startNumber')}
              placeholder="1"
              min={1}
              required
              {...form.getInputProps('startNumber')}
            />

            {isEditing && (
              <Switch
                label={st('numberFormat.statusSwitch')}
                checked={form.values.status === 'active'}
                onChange={(e) =>
                  form.setFieldValue('status', e.currentTarget.checked ? 'active' : 'inactive')
                }
              />
            )}

            {/* Live Preview Box */}
            <Paper withBorder p="sm" radius="md" bg="gray.0">
              <Text size="xs" fw={700} c="dimmed" tt="uppercase">
                {st('numberFormat.previewResult')}
              </Text>
              <Text size="md" fw={700} c="primary.9" ff="monospace" mt={2}>
                {formatExample(
                  form.values.prefix,
                  form.values.startNumber || 1,
                  form.values.suffix
                )}
              </Text>
              <Text size="xs" c="dimmed" mt={4}>
                {st('numberFormat.formatNote')}
              </Text>
            </Paper>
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
            {isEditing ? st('common.saveChanges') : st('numberFormat.create')}
          </Button>
        </Group>
      </form>
    </Drawer>
  );
}

export default NumberFormatFormModal;

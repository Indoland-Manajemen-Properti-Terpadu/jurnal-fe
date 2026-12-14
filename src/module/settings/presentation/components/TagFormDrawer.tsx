import {
  Badge,
  Box,
  Button,
  ColorSwatch,
  Drawer,
  Group,
  Paper,
  Stack,
  Text,
  TextInput,
} from '@mantine/core';
import type { UseFormReturnType } from '@mantine/form';
import { useTranslation } from '@/i18n';
import { validateTagName } from '@/module/settings/domain/settingRules';
import {
  DEFAULT_TAG_COLOR,
  TAG_PRESET_COLORS,
  tint,
} from '@/module/settings/presentation/tagColors';
import drawerStyles from '@/components/FixedDrawer/FixedDrawer.module.css';

export type TagFormValues = { name: string; color: string };

export function TagFormDrawer({
  opened,
  onClose,
  isEditing,
  form,
  onSubmit,
  isPending,
}: Readonly<{
  opened: boolean;
  onClose: () => void;
  isEditing: boolean;
  form: UseFormReturnType<TagFormValues>;
  onSubmit: (values: TagFormValues) => void | Promise<void>;
  isPending: boolean;
}>) {
  const { t: st } = useTranslation('settings');

  return (
    <Drawer
      position="right"
      opened={opened}
      onClose={onClose}
      title={
        <Text fw={700} size="lg" c="dark.8">
          {isEditing ? st('tag.modalEdit') : st('tag.modalAdd')}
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
              label={st('tag.colName')}
              placeholder={st('tag.namePlaceholder')}
              required
              {...form.getInputProps('name')}
            />
            <div>
              <Text size="sm" fw={500} c="dark.8" mb={6}>
                {st('tag.colorLabel')}
              </Text>
              <Group gap="xs">
                {TAG_PRESET_COLORS.map((color) => (
                  <ColorSwatch
                    key={color}
                    color={color}
                    size={28}
                    style={{
                      cursor: 'pointer',
                      border:
                        form.values.color === color
                          ? '2px solid var(--mantine-color-slate-9)'
                          : 'none',
                    }}
                    onClick={() => form.setFieldValue('color', color)}
                  />
                ))}
              </Group>
            </div>
            <Paper withBorder p="sm" radius="md" bg="gray.0">
              <Text size="xs" fw={700} c="dimmed" tt="uppercase">
                {st('tag.previewLabel')}
              </Text>
              <Badge
                mt={4}
                styles={{
                  root: {
                    backgroundColor: tint(form.values.color || DEFAULT_TAG_COLOR, 10),
                    color: form.values.color || DEFAULT_TAG_COLOR,
                    border: `1px solid ${tint(form.values.color || DEFAULT_TAG_COLOR, 30)}`,
                  },
                }}
                size="md"
              >
                {form.values.name || st('tag.sample')}
              </Badge>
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
            disabled={Boolean(validateTagName(form.values.name)) || isPending}
          >
            {isEditing ? st('common.saveChanges') : st('tag.create')}
          </Button>
        </Group>
      </form>
    </Drawer>
  );
}

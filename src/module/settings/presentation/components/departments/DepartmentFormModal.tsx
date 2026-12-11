import { useEffect } from 'react';
import {
  Alert,
  Box,
  Button,
  Drawer,
  Group,
  Stack,
  Switch,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { useForm } from '@mantine/form';
import { IconAlertCircle } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import drawerStyles from '@/components/FixedDrawer/FixedDrawer.module.css';
import {
  DEPARTMENT_LIMITS,
  emptyDepartmentInput,
  toDepartmentInput,
  toDepartmentPayload,
  validateDepartment,
  type Department,
  type DepartmentInput,
} from '@/module/settings/domain/department';
import {
  useCreateDepartment,
  useDepartmentErrorMessage,
  useUpdateDepartment,
} from '@/module/settings/presentation/hooks/useDepartments';

type Props = {
  opened: boolean;
  /** The department being edited; null opens an empty form for a new one. */
  department: Department | null;
  onClose: () => void;
};

export function DepartmentFormModal({ opened, department, onClose }: Readonly<Props>) {
  const { t: st } = useTranslation('settings');
  const create = useCreateDepartment();
  const update = useUpdateDepartment();
  const describe = useDepartmentErrorMessage();
  const saving = create.isPending || update.isPending;
  const failure = create.error ?? update.error;

  const form = useForm<DepartmentInput>({
    initialValues: emptyDepartmentInput(),
    validate: (values) => {
      const issues = validateDepartment(values);
      const message = (key?: string) => (key ? st(`department.validation.${key}`) : null);
      return {
        name: message(issues.name),
        code: message(issues.code),
        description: message(issues.description),
      };
    },
  });
  const canSubmit = Object.keys(validateDepartment(form.values)).length === 0;

  useEffect(() => {
    if (!opened) return;
    create.reset();
    update.reset();
    form.setValues(department ? toDepartmentInput(department) : emptyDepartmentInput());
    form.resetDirty();
    form.clearErrors();
  }, [opened, department]);

  const submit = form.onSubmit((values) => {
    const input = toDepartmentPayload(values);
    if (department) update.mutate({ id: department.id, input }, { onSuccess: onClose });
    else create.mutate(input, { onSuccess: onClose });
  });

  return (
    <Drawer
      position="right"
      opened={opened}
      onClose={onClose}
      title={
        <Text fw={700} size="lg" c="dark.8">
          {st(department ? 'department.modalEdit' : 'department.modalAdd')}
        </Text>
      }
      closeOnClickOutside={!saving}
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
        onSubmit={submit}
        noValidate
        style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}
      >
        <Box p="lg" style={{ flex: 1, minHeight: 0, overflowY: 'auto' }}>
          <Stack gap="lg">
            {failure && (
              <Alert color="red" variant="light" icon={<IconAlertCircle size={18} />}>
                {describe(failure)}
              </Alert>
            )}
            <TextInput
              label={st('department.fieldName')}
              placeholder={st('department.namePlaceholder')}
              required
              data-autofocus
              maxLength={DEPARTMENT_LIMITS.name + 20}
              {...form.getInputProps('name')}
            />
            <TextInput
              label={st('department.fieldCode')}
              description={st('department.codeHint')}
              maxLength={DEPARTMENT_LIMITS.code + 10}
              {...form.getInputProps('code')}
            />
            <Textarea
              label={st('department.fieldDescription')}
              autosize
              minRows={2}
              maxRows={5}
              {...form.getInputProps('description')}
            />
            <Switch
              label={st('department.fieldActive')}
              description={st('department.activeHint')}
              {...form.getInputProps('isActive', { type: 'checkbox' })}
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
          <Button variant="default" onClick={onClose} disabled={saving}>
            {st('common.cancel')}
          </Button>
          <Button type="submit" color="primary" loading={saving} disabled={!canSubmit || saving}>
            {st(department ? 'common.saveChanges' : 'department.create')}
          </Button>
        </Group>
      </form>
    </Drawer>
  );
}

export default DepartmentFormModal;

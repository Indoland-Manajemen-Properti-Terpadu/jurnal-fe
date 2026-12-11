import { Alert, Button, Group, Modal, Stack, Text } from '@mantine/core';
import { IconInfoCircle } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { toApiError } from '@/lib/http/apiError';
import type { Department } from '@/module/settings/domain/department';
import {
  useDeleteDepartment,
  useDepartmentErrorMessage,
} from '@/module/settings/presentation/hooks/useDepartments';

type Props = {
  department: Department | null;
  canEdit: boolean;
  onClose: () => void;
};

/** Confirms a delete and directs used departments to the edit form for status changes. */
export function DepartmentDeleteDialog({ department, canEdit, onClose }: Readonly<Props>) {
  const { t: st } = useTranslation('settings');
  const remove = useDeleteDepartment();
  const describe = useDepartmentErrorMessage();
  const refused = remove.error ? toApiError(remove.error).kind === 'domain' : false;
  const failedOtherwise = remove.error !== null && !refused;

  const close = () => {
    remove.reset();
    onClose();
  };

  return (
    <Modal
      opened={department !== null}
      onClose={close}
      title={
        <Text fw={700}>{st(refused ? 'department.inUseTitle' : 'department.deleteTitle')}</Text>
      }
      radius="lg"
      size="sm"
    >
      {department && (
        <Stack gap="md">
          {refused && (
            <Alert color="orange" variant="light" icon={<IconInfoCircle size={18} />}>
              <Stack gap={4}>
                <Text size="sm">{st('department.inUseBody')}</Text>
                {department.isActive && canEdit && (
                  <Text size="sm">{st('department.inUseHint')}</Text>
                )}
              </Stack>
            </Alert>
          )}
          {failedOtherwise && (
            <Alert color="red" variant="light">
              {describe(remove.error)}
            </Alert>
          )}
          {!refused && (
            <Text size="sm">
              {st('department.deleteConfirm')} <strong>{department.name}</strong>?
            </Text>
          )}
          <Group justify="flex-end" gap="xs">
            {!refused && (
              <Button variant="default" onClick={close}>
                {st('common.cancel')}
              </Button>
            )}
            {refused ? (
              <Button variant="default" onClick={close}>
                {st('common.close')}
              </Button>
            ) : (
              <Button
                color="red"
                loading={remove.isPending}
                onClick={() => remove.mutate(department.id, { onSuccess: close })}
              >
                {st('common.yesDelete')}
              </Button>
            )}
          </Group>
        </Stack>
      )}
    </Modal>
  );
}

export default DepartmentDeleteDialog;

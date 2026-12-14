import { useState } from 'react';
import { Box, Button, Group, Paper, Select, Stack, TextInput } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { IconPlus, IconRefresh, IconSearch } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { Department } from '@/module/settings/domain/department';
import { DepartmentDeleteDialog } from '@/module/settings/presentation/components/departments/DepartmentDeleteDialog';
import { DepartmentFormModal } from '@/module/settings/presentation/components/departments/DepartmentFormModal';
import { DepartmentTable } from '@/module/settings/presentation/components/departments/DepartmentTable';
import { SETTINGS_PAGE_SIZE } from '@/module/settings/presentation/components/SettingsPagination';
import SettingsLayout from '@/module/settings/presentation/components/SettingsLayout';
import {
  useDepartmentList,
  useDepartmentRights,
} from '@/module/settings/presentation/hooks/useDepartments';

type StatusFilter = 'active' | 'inactive';
const SEARCH_DELAY_MS = 300;

export default function DepartmentPage() {
  const { t: st } = useTranslation('settings');
  const rights = useDepartmentRights();
  const [searchInput, setSearchInput] = useState('');
  const [search] = useDebouncedValue(searchInput.trim(), SEARCH_DELAY_MS);
  const [status, setStatus] = useState<StatusFilter | null>(null);
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Department | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [deleting, setDeleting] = useState<Department | null>(null);

  const list = useDepartmentList({
    search,
    isActive: status === null ? undefined : status === 'active',
    page,
    limit: SETTINGS_PAGE_SIZE,
  });

  const canCreate = rights.create;
  const canUpdate = rights.update;
  const canDelete = rights.delete;
  const hasFilters = search !== '' || status !== null;

  const openForm = (department: Department | null) => {
    setEditing(department);
    setFormOpen(true);
  };
  const resetFilters = () => {
    setSearchInput('');
    setStatus(null);
    setPage(1);
  };

  return (
    <SettingsLayout
      title={st('department.title')}
      description={st('department.description')}
      action={
        <Group gap="xs">
          <Button
            variant="default"
            leftSection={<IconRefresh size={16} />}
            loading={list.isFetching && !list.isLoading}
            onClick={() => list.refetch()}
          >
            {st('common.refresh')}
          </Button>
          {canCreate && (
            <Button
              color="primary"
              leftSection={<IconPlus size={16} />}
              onClick={() => openForm(null)}
            >
              {st('department.addNew')}
            </Button>
          )}
        </Group>
      }
    >
      <Paper withBorder radius="lg" p={0} bg="white" style={{ overflow: 'hidden' }}>
        <Box
          bg="var(--jurnal-color-table-header)"
          px="lg"
          py="sm"
          style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}
        >
          <Group gap="sm" wrap="wrap">
            <TextInput
              placeholder={st('department.search')}
              aria-label={st('department.search')}
              leftSection={<IconSearch size={16} />}
              value={searchInput}
              onChange={(event) => {
                setSearchInput(event.currentTarget.value);
                setPage(1);
              }}
              w={{ base: '100%', sm: 320 }}
              radius="md"
            />
            <Select
              aria-label={st('department.filterStatus')}
              placeholder={`${st('department.filterStatus')}: ${st('department.filterAll')}`}
              data={(['active', 'inactive'] as const).map((value) => ({
                value,
                label: st(`department.status.${value}`),
              }))}
              value={status}
              onChange={(value) => {
                setStatus(value as StatusFilter | null);
                setPage(1);
              }}
              clearable
              radius="md"
              w={{ base: '100%', sm: 190 }}
            />
          </Group>
        </Box>
        <Stack p="md" gap="md">
          <DepartmentTable
            data={list.data}
            loading={list.isLoading}
            failed={list.isError}
            hasFilters={hasFilters}
            canCreate={canCreate}
            canUpdate={canUpdate}
            canDelete={canDelete}
            onRetry={() => list.refetch()}
            onResetFilters={resetFilters}
            onAddNew={() => openForm(null)}
            onPageChange={setPage}
            onEdit={openForm}
            onDelete={setDeleting}
          />
        </Stack>
      </Paper>

      <DepartmentFormModal
        opened={formOpen}
        department={editing}
        onClose={() => setFormOpen(false)}
      />
      <DepartmentDeleteDialog
        department={deleting}
        canEdit={canUpdate}
        onClose={() => setDeleting(null)}
      />
    </SettingsLayout>
  );
}

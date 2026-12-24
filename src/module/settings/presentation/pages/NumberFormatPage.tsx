import { useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Group,
  Paper,
  Select,
  Skeleton,
  Stack,
  Table,
  Text,
  TextInput,
  ThemeIcon,
  Title,
  Tooltip,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { useForm } from '@mantine/form';
import {
  IconEdit,
  IconHash,
  IconPlus,
  IconRefresh,
  IconSearch,
  IconTrash,
} from '@tabler/icons-react';
import SettingsLayout from '@/module/settings/presentation/components/SettingsLayout';
import { SettingsImportAction } from '@/module/settings/presentation/components/SettingsImportAction';
import { SETTINGS_PAGE_SIZE } from '@/module/settings/presentation/components/SettingsPagination';
import { SettingsPaginationSummary } from '@/module/settings/presentation/components/SettingsPaginationSummary';
import {
  useCreateNumberFormat,
  useDeleteNumberFormat,
  useNumberFormats,
  useNumberFormatTypes,
  useUpdateNumberFormat,
} from '@/module/settings/presentation/hooks/useNumberFormats';
import type { NumberFormat } from '@/module/settings/domain/settingTypes';

import { formatExample } from '@/module/settings/domain/numberFormatTypes';
import {
  validateNumberFormatPrefix,
  validateStartNumber,
  type SettingValidationKey,
} from '@/module/settings/domain/settingRules';
import { useTranslation } from '@/i18n';
import {
  NumberFormatFormModal,
  type NumberFormatFormValues,
} from '@/module/settings/presentation/components/NumberFormatFormModal';

import { DeleteConfirmModal } from '@/module/settings/presentation/components/DeleteConfirmModal';

export default function NumberFormatPage() {
  const { t: st } = useTranslation('settings');
  const { data: formats = [], isLoading, refetch } = useNumberFormats();
  const { data: types = [] } = useNumberFormatTypes();
  const labelOf = (type: string) => types.find((entry) => entry.type === type)?.label ?? type;
  const createMutation = useCreateNumberFormat();
  const updateMutation = useUpdateNumberFormat();
  const deleteMutation = useDeleteNumberFormat();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [page, setPage] = useState(1);

  // Modal State
  const [modalOpened, { open: openModal, close: closeModal }] = useDisclosure(false);
  const [editingFormat, setEditingFormat] = useState<NumberFormat | null>(null);

  // Delete Confirmation State
  const [deleteModalOpened, { open: openDeleteModal, close: closeDeleteModal }] =
    useDisclosure(false);
  const [deletingFormat, setDeletingFormat] = useState<NumberFormat | null>(null);

  const msg = (key: SettingValidationKey | null) => (key ? st(key) : null);
  const form = useForm<NumberFormatFormValues>({
    initialValues: {
      type: '',
      prefix: '',
      suffix: '',
      startNumber: 1,
      status: 'active',
    },
    validate: {
      prefix: (val) => msg(validateNumberFormatPrefix(val)),
      startNumber: (val) => msg(validateStartNumber(val)),
    },
  });

  const handleOpenAdd = () => {
    setEditingFormat(null);
    form.reset();
    openModal();
  };

  const handleOpenEdit = (nf: NumberFormat) => {
    setEditingFormat(nf);
    form.setValues({
      type: nf.type,
      prefix: nf.prefix || '',
      suffix: nf.suffix || '',
      startNumber: nf.startNumber || 1,
      status: nf.status || 'active',
    });
    openModal();
  };

  const handleSubmit = async (values: typeof form.values) => {
    if (editingFormat) {
      await updateMutation.mutateAsync({
        id: editingFormat.id,
        payload: {
          prefix: values.prefix,
          suffix: values.suffix,
          startNumber: values.startNumber,
          status: values.status,
        },
      });
    } else {
      await createMutation.mutateAsync({
        type: values.type,
        prefix: values.prefix,
        suffix: values.suffix,
        startNumber: values.startNumber,
      });
    }
    closeModal();
  };

  const handleConfirmDelete = async () => {
    if (!deletingFormat) return;
    await deleteMutation.mutateAsync(deletingFormat.id);
    closeDeleteModal();
  };

  const filteredFormats = formats.filter(
    (f) =>
      (statusFilter === 'all' || f.status === statusFilter) &&
      (f.type.toLowerCase().includes(search.toLowerCase()) ||
        labelOf(f.type).toLowerCase().includes(search.toLowerCase()) ||
        f.prefix.toLowerCase().includes(search.toLowerCase()) ||
        f.suffix.toLowerCase().includes(search.toLowerCase()))
  );
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filteredFormats.length / SETTINGS_PAGE_SIZE))
  );
  const visibleFormats = filteredFormats.slice(
    (currentPage - 1) * SETTINGS_PAGE_SIZE,
    currentPage * SETTINGS_PAGE_SIZE
  );

  return (
    <SettingsLayout
      title={st('numberFormat.title')}
      description={st('numberFormat.description')}
      action={
        <Group gap="xs">
          <Button
            variant="default"
            leftSection={<IconRefresh size={16} />}
            onClick={() => refetch()}
          >
            {st('common.refresh')}
          </Button>
          <SettingsImportAction
            kind="numberFormats"
            label={st('numberFormat.addNew')}
            onAdd={handleOpenAdd}
          />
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
              placeholder={st('numberFormat.search')}
              leftSection={<IconSearch size={16} />}
              value={search}
              onChange={(e) => {
                setSearch(e.currentTarget.value);
                setPage(1);
              }}
              w={{ base: '100%', sm: 260 }}
              radius="md"
            />
            <Select
              aria-label={st('listFilter.status')}
              data={[
                { value: 'all', label: st('listFilter.all') },
                { value: 'active', label: st('listFilter.active') },
                { value: 'inactive', label: st('listFilter.inactive') },
              ]}
              value={statusFilter}
              onChange={(value) => {
                setStatusFilter(value ?? 'all');
                setPage(1);
              }}
              w={{ base: '100%', sm: 180 }}
              allowDeselect={false}
            />
          </Group>
        </Box>

        <Stack p="md" gap="md">
          {isLoading ? (
            <Box p="xl">
              <Stack gap="md">
                <Skeleton height={40} radius="md" />
                <Skeleton height={40} radius="md" />
              </Stack>
            </Box>
          ) : filteredFormats.length === 0 ? (
            <Paper withBorder radius="md" p="xl" bg="white" ta="center">
              <ThemeIcon size={48} radius="xl" color="primary" variant="light" mx="auto" mb="sm">
                <IconHash size={24} />
              </ThemeIcon>
              <Title order={4} c="dark.8">
                {st('numberFormat.emptyTitle')}
              </Title>
              <Text size="sm" c="dimmed" mt={4} maw={420} mx="auto">
                {st('numberFormat.emptyDescription')}
              </Text>
              <Button
                mt="md"
                color="primary"
                leftSection={<IconPlus size={16} />}
                onClick={handleOpenAdd}
              >
                {st('numberFormat.addFormat')}
              </Button>
            </Paper>
          ) : (
            <Stack gap="sm">
              <Paper withBorder radius="md" p={0} bg="white" style={{ overflow: 'hidden' }}>
                <Table.ScrollContainer minWidth={760}>
                  <Table highlightOnHover verticalSpacing="sm" horizontalSpacing="md">
                    <Table.Thead bg="gray.0">
                      <Table.Tr>
                        <Table.Th style={{ width: '18%' }}>{st('numberFormat.colType')}</Table.Th>
                        <Table.Th style={{ width: '18%' }}>{st('numberFormat.colAffix')}</Table.Th>
                        <Table.Th style={{ width: '28%' }}>
                          {st('numberFormat.colPreview')}
                        </Table.Th>
                        <Table.Th style={{ width: '12%' }}>{st('numberFormat.colLast')}</Table.Th>
                        <Table.Th style={{ width: '12%' }}>{st('numberFormat.colStatus')}</Table.Th>
                        <Table.Th style={{ width: '12%', textAlign: 'right' }}>
                          {st('common.actions')}
                        </Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {visibleFormats.map((nf) => (
                        <Table.Tr key={nf.id}>
                          <Table.Td>
                            <Badge color="primary" variant="light" size="sm">
                              {labelOf(nf.type)}
                            </Badge>
                          </Table.Td>
                          <Table.Td>
                            <Text size="sm" fw={600} c="dark.8">
                              {nf.prefix || '—'}
                            </Text>
                            {nf.suffix && (
                              <Text size="xs" c="dimmed">
                                {st('numberFormat.suffixLabel')} {nf.suffix}
                              </Text>
                            )}
                          </Table.Td>
                          <Table.Td>
                            <Text size="sm" fw={700} ff="monospace" c="primary.9">
                              {formatExample(
                                nf.prefix,
                                nf.currentNumber || nf.startNumber,
                                nf.suffix
                              )}
                            </Text>
                          </Table.Td>
                          <Table.Td>
                            <Text size="xs" fw={600} c="dark.7">
                              {nf.currentNumber || nf.startNumber}
                            </Text>
                          </Table.Td>
                          <Table.Td>
                            <Badge
                              color={nf.status === 'active' ? 'teal' : 'gray'}
                              variant={nf.status === 'active' ? 'filled' : 'light'}
                              size="xs"
                            >
                              {nf.status === 'active'
                                ? st('numberFormat.statusActive')
                                : st('numberFormat.statusInactive')}
                            </Badge>
                          </Table.Td>
                          <Table.Td style={{ textAlign: 'right' }}>
                            <Group gap={4} justify="flex-end" wrap="nowrap">
                              <Tooltip label={st('numberFormat.edit')}>
                                <ActionIcon
                                  variant="subtle"
                                  color="primary"
                                  onClick={() => handleOpenEdit(nf)}
                                >
                                  <IconEdit size={16} />
                                </ActionIcon>
                              </Tooltip>
                              <Tooltip label={st('numberFormat.delete')}>
                                <ActionIcon
                                  variant="subtle"
                                  color="red"
                                  onClick={() => {
                                    setDeletingFormat(nf);
                                    openDeleteModal();
                                  }}
                                >
                                  <IconTrash size={16} />
                                </ActionIcon>
                              </Tooltip>
                            </Group>
                          </Table.Td>
                        </Table.Tr>
                      ))}
                    </Table.Tbody>
                  </Table>
                </Table.ScrollContainer>
              </Paper>
              <SettingsPaginationSummary
                total={filteredFormats.length}
                page={currentPage}
                onChange={setPage}
                showing={st('numberFormat.paginationShowing')}
                of={st('numberFormat.paginationOf')}
                noun={st('numberFormat.paginationUnits')}
              />
            </Stack>
          )}
        </Stack>
      </Paper>

      {/* Form Modal */}
      <NumberFormatFormModal
        opened={modalOpened}
        onClose={closeModal}
        isEditing={Boolean(editingFormat)}
        form={form}
        onSubmit={handleSubmit}
        isPending={createMutation.isPending || updateMutation.isPending}
        types={types}
      />

      <DeleteConfirmModal
        opened={deleteModalOpened}
        onClose={closeDeleteModal}
        title={st('numberFormat.deleteTitle')}
        onConfirm={handleConfirmDelete}
        loading={deleteMutation.isPending}
      >
        {st('numberFormat.deleteConfirm')} <strong>{deletingFormat?.prefix}</strong>?
      </DeleteConfirmModal>
    </SettingsLayout>
  );
}

import { useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  ColorSwatch,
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
  IconPlus,
  IconRefresh,
  IconSearch,
  IconTag,
  IconTrash,
} from '@tabler/icons-react';
import SettingsLayout from '@/module/settings/presentation/components/SettingsLayout';
import { SETTINGS_PAGE_SIZE } from '@/module/settings/presentation/components/SettingsPagination';
import { SettingsPaginationSummary } from '@/module/settings/presentation/components/SettingsPaginationSummary';
import {
  useCreateTag,
  useDeleteTag,
  useTags,
  useUpdateTag,
} from '@/module/settings/presentation/hooks/useTags';
import type { Tag } from '@/module/settings/domain/settingTypes';

import { validateTagName, type SettingValidationKey } from '@/module/settings/domain/settingRules';
import { useTranslation } from '@/i18n';

import { DeleteConfirmModal } from '@/module/settings/presentation/components/DeleteConfirmModal';
import {
  TagFormDrawer,
  type TagFormValues,
} from '@/module/settings/presentation/components/TagFormDrawer';

import { DEFAULT_TAG_COLOR, tint } from '@/module/settings/presentation/tagColors';

export default function TagSettingPage() {
  const { t: st } = useTranslation('settings');
  const [search, setSearch] = useState('');
  const [colorFilter, setColorFilter] = useState('all');
  const [page, setPage] = useState(1);
  const { data: tags = [], isLoading, refetch } = useTags({ search: search || undefined });
  const filteredTags = tags.filter(
    (tag) =>
      colorFilter === 'all' ||
      (colorFilter === 'default'
        ? (tag.color || DEFAULT_TAG_COLOR) === DEFAULT_TAG_COLOR
        : (tag.color || DEFAULT_TAG_COLOR) !== DEFAULT_TAG_COLOR)
  );
  const currentPage = Math.min(
    page,
    Math.max(1, Math.ceil(filteredTags.length / SETTINGS_PAGE_SIZE))
  );
  const visibleTags = filteredTags.slice(
    (currentPage - 1) * SETTINGS_PAGE_SIZE,
    currentPage * SETTINGS_PAGE_SIZE
  );
  const createMutation = useCreateTag();
  const updateMutation = useUpdateTag();
  const deleteMutation = useDeleteTag();

  // Modal State
  const [modalOpened, { open: openModal, close: closeModal }] = useDisclosure(false);
  const [editingTag, setEditingTag] = useState<Tag | null>(null);

  // Delete Confirmation State
  const [deleteModalOpened, { open: openDeleteModal, close: closeDeleteModal }] =
    useDisclosure(false);
  const [deletingTag, setDeletingTag] = useState<Tag | null>(null);

  const msg = (key: SettingValidationKey | null) => (key ? st(key) : null);
  const form = useForm<TagFormValues>({
    initialValues: {
      name: '',
      color: DEFAULT_TAG_COLOR,
    },
    validate: {
      name: (val) => msg(validateTagName(val)),
    },
  });

  const handleOpenAdd = () => {
    setEditingTag(null);
    form.reset();
    openModal();
  };

  const handleOpenEdit = (tag: Tag) => {
    setEditingTag(tag);
    form.setValues({
      name: tag.name,
      color: tag.color || DEFAULT_TAG_COLOR,
    });
    openModal();
  };

  const handleSubmit = async (values: typeof form.values) => {
    if (editingTag) {
      await updateMutation.mutateAsync({
        id: editingTag.id,
        payload: {
          name: values.name,
          color: values.color,
        },
      });
    } else {
      await createMutation.mutateAsync({
        name: values.name,
        color: values.color,
      });
    }
    closeModal();
  };

  const handleConfirmDelete = async () => {
    if (!deletingTag) return;
    await deleteMutation.mutateAsync(deletingTag.id);
    closeDeleteModal();
  };

  return (
    <SettingsLayout
      title={st('tag.title')}
      description={st('tag.description')}
      action={
        <Group gap="xs">
          <Button
            variant="default"
            leftSection={<IconRefresh size={16} />}
            onClick={() => refetch()}
          >
            {st('common.refresh')}
          </Button>
          <Button color="primary" leftSection={<IconPlus size={16} />} onClick={handleOpenAdd}>
            {st('tag.addNew')}
          </Button>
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
              placeholder={st('tag.search')}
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
              aria-label={st('listFilter.color')}
              data={[
                { value: 'all', label: st('listFilter.all') },
                { value: 'default', label: st('listFilter.defaultColor') },
                { value: 'other', label: st('listFilter.otherColor') },
              ]}
              value={colorFilter}
              onChange={(value) => {
                setColorFilter(value ?? 'all');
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
          ) : filteredTags.length === 0 ? (
            <Paper withBorder radius="md" p="xl" bg="white" ta="center">
              <ThemeIcon size={48} radius="xl" color="primary" variant="light" mx="auto" mb="sm">
                <IconTag size={24} />
              </ThemeIcon>
              <Title order={4} c="dark.8">
                {st('tag.emptyTitle')}
              </Title>
              <Text size="sm" c="dimmed" mt={4} maw={400} mx="auto">
                {st('tag.emptyDescription')}
              </Text>
              <Button
                mt="md"
                color="primary"
                leftSection={<IconPlus size={16} />}
                onClick={handleOpenAdd}
              >
                {st('tag.addTag')}
              </Button>
            </Paper>
          ) : (
            <Stack gap="sm">
              <Paper withBorder radius="md" p={0} bg="white" style={{ overflow: 'hidden' }}>
                <Table.ScrollContainer minWidth={600}>
                  <Table highlightOnHover verticalSpacing="sm" horizontalSpacing="md">
                    <Table.Thead bg="gray.0">
                      <Table.Tr>
                        <Table.Th style={{ width: '35%' }}>{st('tag.colName')}</Table.Th>
                        <Table.Th style={{ width: '25%' }}>{st('tag.colBadge')}</Table.Th>
                        <Table.Th style={{ width: '20%' }}>{st('tag.colUsed')}</Table.Th>
                        <Table.Th style={{ width: '20%', textAlign: 'right' }}>
                          {st('common.actions')}
                        </Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {visibleTags.map((tag) => (
                        <Table.Tr key={tag.id}>
                          <Table.Td>
                            <Group gap="xs">
                              <ColorSwatch color={tag.color || DEFAULT_TAG_COLOR} size={14} />
                              <Text fw={600} size="sm" c="dark.8">
                                {tag.name}
                              </Text>
                            </Group>
                          </Table.Td>
                          <Table.Td>
                            <Badge
                              styles={{
                                root: {
                                  backgroundColor: tint(tag.color || DEFAULT_TAG_COLOR, 10),
                                  color: tag.color || DEFAULT_TAG_COLOR,
                                  border: `1px solid ${tint(tag.color || DEFAULT_TAG_COLOR, 30)}`,
                                },
                              }}
                              size="md"
                            >
                              {tag.name}
                            </Badge>
                          </Table.Td>
                          <Table.Td>
                            <Text size="sm" c={tag.productUsageCount ? 'dark.8' : 'dimmed'}>
                              {tag.productUsageCount
                                ? st('tag.usedProducts', { count: tag.productUsageCount })
                                : st('tag.unused')}
                            </Text>
                          </Table.Td>
                          <Table.Td style={{ textAlign: 'right' }}>
                            <Group gap={4} justify="flex-end" wrap="nowrap">
                              <Tooltip label={st('tag.edit')}>
                                <ActionIcon
                                  variant="subtle"
                                  color="primary"
                                  aria-label={`${st('tag.edit')}: ${tag.name}`}
                                  onClick={() => handleOpenEdit(tag)}
                                >
                                  <IconEdit size={16} />
                                </ActionIcon>
                              </Tooltip>
                              <Tooltip label={st('tag.delete')}>
                                <ActionIcon
                                  variant="subtle"
                                  color="red"
                                  aria-label={`${st('tag.delete')}: ${tag.name}`}
                                  onClick={() => {
                                    setDeletingTag(tag);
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
                total={filteredTags.length}
                page={currentPage}
                onChange={setPage}
                showing={st('tag.paginationShowing')}
                of={st('tag.paginationOf')}
                noun={st('tag.paginationUnits')}
              />
            </Stack>
          )}
        </Stack>
      </Paper>

      <TagFormDrawer
        opened={modalOpened}
        onClose={closeModal}
        isEditing={Boolean(editingTag)}
        form={form}
        onSubmit={handleSubmit}
        isPending={createMutation.isPending || updateMutation.isPending}
      />

      <DeleteConfirmModal
        opened={deleteModalOpened}
        onClose={closeDeleteModal}
        title={st('tag.deleteTitle')}
        onConfirm={handleConfirmDelete}
        loading={deleteMutation.isPending}
      >
        {st('tag.deleteConfirm')} <strong>{deletingTag?.name}</strong>?
        {deletingTag?.productUsageCount
          ? ` ${st('tag.deleteUsed', { count: deletingTag.productUsageCount })}`
          : null}
      </DeleteConfirmModal>
    </SettingsLayout>
  );
}

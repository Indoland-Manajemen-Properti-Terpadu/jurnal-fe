import { useState } from 'react';
import {
  ActionIcon,
  Badge,
  Box,
  Button,
  Card,
  Group,
  Menu,
  Pagination,
  Paper,
  ScrollArea,
  Skeleton,
  SimpleGrid,
  Stack,
  Tabs,
  Text,
  TextInput,
  ThemeIcon,
} from '@mantine/core';
import {
  IconApps,
  IconDots,
  IconEdit,
  IconEye,
  IconLock,
  IconSearch,
  IconShieldCheck,
  IconTrash,
  IconUsers,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { EmptyState } from '@/components/EmptyState';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import type { AccessRole } from '@/module/user-management/domain/accessRole';
import { grantedMenus } from '@/module/user-management/domain/rolePermissions';
import { useMyGrants } from '@/module/user-management/presentation/hooks/useMyGrants';
import { useDeleteRole } from '@/module/user-management/presentation/hooks/useRoleMutations';
import { useRoles } from '@/module/user-management/presentation/hooks/useRoles';
import { useUsers } from '@/module/user-management/presentation/hooks/useUsers';
import { isForbidden } from '@/module/user-management/infrastructure/apiError';
import { SITE_USERS_LIMIT } from './directory';
import { DeleteRoleModal } from './DeleteRoleModal';

const PAGE_SIZE = 10;
const roleRoute = (path: string, id: string) => path.replace(':id', id);

export default function RoleList() {
  const { t } = useTranslation('userManagement');
  const navigate = useNavigate();
  const roles = useRoles();
  const users = useUsers({ page: 1, limit: SITE_USERS_LIMIT });
  const { canRoles } = useMyGrants();
  const [pending, setPending] = useState<AccessRole | null>(null);
  const [query, setQuery] = useState('');
  const [kind, setKind] = useState('all');
  const [page, setPage] = useState(1);
  const remove = useDeleteRole(() => setPending(null));

  if (roles.isError) {
    const denied = isForbidden(roles.error);
    return (
      <Paper withBorder radius="lg" p="xl" bg="white">
        <EmptyState
          title={t(denied ? 'common.noAccess' : 'common.loadFailed')}
          description={denied ? t('common.noAccessHint') : ''}
          actionLabel={denied ? undefined : t('common.retry')}
          onAction={denied ? undefined : () => roles.refetch()}
        />
      </Paper>
    );
  }

  const filtered = (roles.data ?? []).filter(
    (role) =>
      (kind === 'all' || (kind === 'default') === role.isDefault) &&
      `${role.name} ${role.description}`.toLocaleLowerCase().includes(query.toLocaleLowerCase())
  );
  const allCount = roles.data?.length ?? 0;
  const defaultCount = roles.data?.filter((role) => role.isDefault).length ?? 0;
  const customCount = allCount - defaultCount;
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const visible = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);
  const reset = () => {
    setQuery('');
    setKind('all');
    setPage(1);
  };

  const memberCount = (roleId: string) =>
    (users.data?.results ?? []).filter((user) => user.accessRoleIds.includes(roleId)).length;

  const renderRoleCard = (role: AccessRole) => {
    const canManage = !role.isDefault && canRoles('update');
    const openRole = (mode: 'view' | 'edit') => {
      navigate(
        roleRoute(
          mode === 'view' ? routes.userManagement.roleDetail : routes.userManagement.editRole,
          role.id
        )
      );
    };

    return (
      <Card
        key={role.id}
        withBorder
        radius="md"
        padding="md"
        bg="white"
        style={{ display: 'flex', flexDirection: 'column', minHeight: 224 }}
      >
        <Stack gap="md" style={{ flex: 1 }}>
          <Group justify="space-between" align="flex-start" wrap="nowrap">
            <Group gap="sm" align="flex-start" wrap="nowrap" style={{ minWidth: 0 }}>
              <ThemeIcon
                size={40}
                radius="md"
                variant="light"
                color={role.isDefault ? 'gray' : 'primary'}
              >
                {role.isDefault ? <IconLock size={20} /> : <IconShieldCheck size={20} />}
              </ThemeIcon>
              <Stack gap={4} style={{ minWidth: 0 }}>
                <Text fw={650} size="sm" lineClamp={1}>
                  {role.name}
                </Text>
                <Badge
                  variant="light"
                  color={role.isDefault ? 'gray' : 'primary'}
                  size="xs"
                  w="fit-content"
                >
                  {t(role.isDefault ? 'roles.sectionDefault' : 'roles.sectionCustom')}
                </Badge>
              </Stack>
            </Group>
            <Menu position="bottom-end" shadow="md" width={200}>
              <Menu.Target>
                <ActionIcon
                  variant="subtle"
                  color="gray"
                  aria-label={t('roles.actionsLabel', { name: role.name })}
                >
                  <IconDots size={18} />
                </ActionIcon>
              </Menu.Target>
              <Menu.Dropdown>
                <Menu.Item leftSection={<IconEye size={16} />} onClick={() => openRole('view')}>
                  {t('roles.menu.view')}
                </Menu.Item>
                {canManage && (
                  <Menu.Item leftSection={<IconEdit size={16} />} onClick={() => openRole('edit')}>
                    {t('roles.menu.edit')}
                  </Menu.Item>
                )}
                {!role.isDefault && canRoles('delete') && (
                  <Menu.Item
                    color="red"
                    leftSection={<IconTrash size={16} />}
                    onClick={() => setPending(role)}
                  >
                    {t('roles.menu.delete')}
                  </Menu.Item>
                )}
              </Menu.Dropdown>
            </Menu>
          </Group>

          <Text size="sm" c="dimmed" lineClamp={2} mih={40}>
            {role.description || t('roles.noDescription')}
          </Text>

          <Group gap="lg" wrap="wrap" mt="auto">
            <Group gap={6} wrap="nowrap">
              <IconApps size={16} color="var(--mantine-color-dimmed)" />
              <Text size="xs" c="dimmed">
                {t('roles.accessCount', { count: grantedMenus(role.permissions).length })}
              </Text>
            </Group>
            <Group gap={6} wrap="nowrap">
              <IconUsers size={16} color="var(--mantine-color-dimmed)" />
              <Text size="xs" c="dimmed">
                {t('roles.memberCount', { count: memberCount(role.id) })}
              </Text>
            </Group>
          </Group>

          <Button
            variant={canManage ? 'light' : 'default'}
            color="primary"
            leftSection={canManage ? <IconEdit size={16} /> : <IconEye size={16} />}
            onClick={() => openRole(canManage ? 'edit' : 'view')}
          >
            {canManage ? t('strip.manage') : t('roles.menu.view')}
          </Button>
        </Stack>
      </Card>
    );
  };

  return (
    <Paper withBorder radius="lg" p={0} bg="white" style={{ overflow: 'hidden' }}>
      <Box
        px="md"
        pt="sm"
        pb={6}
        bg="white"
        style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}
      >
        <Tabs
          value={kind}
          onChange={(value) => {
            setKind(value ?? 'all');
            setPage(1);
          }}
          color="primary"
          variant="pills"
          radius="md"
          aria-label={t('roles.filter')}
        >
          <ScrollArea type="never">
            <Tabs.List style={{ flexWrap: 'nowrap' }}>
              <Tabs.Tab value="all">
                <Group gap={7} wrap="nowrap">
                  <IconApps size={16} />
                  <span>{t('roles.tabAll', { count: allCount })}</span>
                </Group>
              </Tabs.Tab>
              <Tabs.Tab value="default">
                <Group gap={7} wrap="nowrap">
                  <IconLock size={16} />
                  <span>{t('roles.tabDefault', { count: defaultCount })}</span>
                </Group>
              </Tabs.Tab>
              <Tabs.Tab value="custom">
                <Group gap={7} wrap="nowrap">
                  <IconShieldCheck size={16} />
                  <span>{t('roles.tabCustom', { count: customCount })}</span>
                </Group>
              </Tabs.Tab>
            </Tabs.List>
          </ScrollArea>
        </Tabs>
      </Box>
      <Box
        bg="var(--jurnal-color-table-header)"
        px="md"
        py="sm"
        style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}
      >
        <Group gap="sm" wrap="wrap">
          <TextInput
            aria-label={t('roles.search')}
            placeholder={t('roles.search')}
            leftSection={<IconSearch size={16} />}
            value={query}
            onChange={(event) => {
              setQuery(event.currentTarget.value);
              setPage(1);
            }}
            w={{ base: '100%', sm: 320 }}
          />
        </Group>
      </Box>
      <Stack gap="md" p="md">
        {filtered.length === 0 && !roles.isLoading ? (
          <Paper withBorder radius="md" p="xl" bg="white">
            <EmptyState
              title={t('roles.noResults')}
              description={t('roles.noResultsHint')}
              actionLabel={t('users.noMatch.reset')}
              onAction={reset}
            />
          </Paper>
        ) : (
          <SimpleGrid cols={{ base: 1, sm: 2, xl: 3 }} spacing="md">
            {roles.isLoading
              ? [0, 1, 2, 3, 4, 5].map((item) => <Skeleton key={item} height={224} radius="md" />)
              : visible.map(renderRoleCard)}
          </SimpleGrid>
        )}
        {filtered.length > 0 && !roles.isLoading && (
          <Group justify="space-between" wrap="wrap" gap="sm">
            <Text size="xs" c="dimmed">
              {t('roles.pagination', {
                from: (safePage - 1) * PAGE_SIZE + 1,
                to: Math.min(safePage * PAGE_SIZE, filtered.length),
                total: filtered.length,
              })}
            </Text>
            {filtered.length > PAGE_SIZE && (
              <Pagination
                total={totalPages}
                value={safePage}
                onChange={setPage}
                size="sm"
                color="primary"
              />
            )}
          </Group>
        )}
        <DeleteRoleModal
          opened={pending !== null}
          name={pending?.name ?? ''}
          isPending={remove.isPending}
          onClose={() => setPending(null)}
          onConfirm={() => pending && remove.mutate(pending)}
        />
      </Stack>
    </Paper>
  );
}

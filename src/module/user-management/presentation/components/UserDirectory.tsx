import { useMemo, useState } from 'react';
import {
  ActionIcon,
  Avatar,
  Badge,
  Box,
  Button,
  Group,
  Menu,
  Pagination,
  Paper,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  VisuallyHidden,
} from '@mantine/core';
import {
  IconDots,
  IconEdit,
  IconPlayerPause,
  IconPlayerPlay,
  IconSearch,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import { deactivateBlockReason } from '@/module/user-management/domain/userRules';
import { accessLevelOf, filterUsers, pageOf } from '@/module/user-management/domain/userDirectory';
import type { ManagedUser } from '@/module/user-management/domain/userTypes';
import { useMyGrants, useMyId } from '@/module/user-management/presentation/hooks/useMyGrants';
import { useRoles } from '@/module/user-management/presentation/hooks/useRoles';
import { useSetUserActive } from '@/module/user-management/presentation/hooks/useUserMutations';
import { useUsers } from '@/module/user-management/presentation/hooks/useUsers';
import { isForbidden } from '@/module/user-management/infrastructure/apiError';
import { AccessLevelBadge } from './AccessLevelBadge';
import { DeactivateUserModal } from './DeactivateUserModal';
import { SITE_USERS_LIMIT, initialsOf } from './directory';
import { formatDay } from './formatters';
import { pillProps } from './pillProps';
import { StatusBadge } from './StatusBadge';
import { TableBody } from './TableBody';
import { UserRoleTabs } from './UserRoleTabs';

const PAGE_SIZE = 10;
const MAX_VISIBLE_ROLES = 2;
const ALL_TAB = 'all';

/** The people of the site: a tab per role in use, a search box and the table. */
export default function UserDirectory() {
  const { t } = useTranslation('userManagement');
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [roleId, setRoleId] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState<string>(ALL_TAB);
  const [pending, setPending] = useState<ManagedUser | null>(null);

  const users = useUsers({ page: 1, limit: SITE_USERS_LIMIT });
  const roles = useRoles();
  const { canUsers } = useMyGrants();
  const { data: myId } = useMyId();
  const setActive = useSetUserActive(() => setPending(null));

  const everyone = useMemo(() => users.data?.results ?? [], [users.data]);
  const allRoles = useMemo(() => roles.data ?? [], [roles.data]);
  const roleName = useMemo(() => new Map(allRoles.map((role) => [role.id, role.name])), [allRoles]);
  const filtered = useMemo(
    () =>
      filterUsers(everyone, { roleId, query }).filter(
        (user) => status === ALL_TAB || user.isActive === (status === 'active')
      ),
    [everyone, roleId, query, status]
  );
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const currentPage = Math.min(page, totalPages);
  const results = pageOf(filtered, currentPage, PAGE_SIZE);
  const total = users.data?.totalResults ?? 0;
  const from = filtered.length === 0 ? 0 : (currentPage - 1) * PAGE_SIZE + 1;
  const to = Math.min(currentPage * PAGE_SIZE, filtered.length);
  const canCreate = canUsers('create');
  const isFiltered = roleId !== null || status !== ALL_TAB || query.trim() !== '';

  // The list already holds the whole site, so it also tells whether this is the last active Super Admin;
  // the API stays the final judge.
  const blocked = pending
    ? deactivateBlockReason({
        user: pending,
        currentUserId: myId,
        roles: allRoles,
        siteUsers: everyone,
      })
    : null;

  const resetFilters = () => {
    setRoleId(null);
    setStatus(ALL_TAB);
    setQuery('');
    setPage(1);
  };

  const toggle = (user: ManagedUser) => {
    if (user.isActive) {
      setPending(user);
    } else {
      setActive.mutate({ user, isActive: true });
    }
  };

  const openUser = (user: ManagedUser) =>
    navigate(routes.userManagement.userDetail.replace(':userId', user.id), {
      state: { user },
    });

  return (
    <Paper withBorder radius="lg" p={0} bg="white" style={{ overflow: 'hidden' }}>
      <UserRoleTabs
        roles={allRoles}
        users={everyone}
        value={roleId}
        onChange={(nextRole) => {
          setRoleId(nextRole);
          setPage(1);
        }}
      />
      <Box
        bg="var(--jurnal-color-table-header)"
        px="md"
        py="sm"
        style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}
      >
        <Group gap="sm" wrap="wrap">
          <TextInput
            value={query}
            onChange={(event) => {
              setQuery(event.currentTarget.value);
              setPage(1);
            }}
            placeholder={t('users.search')}
            aria-label={t('users.search')}
            leftSection={<IconSearch size={16} />}
            w={{ base: '100%', sm: 360 }}
          />
          <Select
            aria-label={t('users.filterStatus')}
            value={status}
            data={[
              { value: ALL_TAB, label: t('users.allStatuses') },
              { value: 'active', label: t('common.active') },
              { value: 'inactive', label: t('common.inactive') },
            ]}
            onChange={(value) => {
              setStatus(value ?? ALL_TAB);
              setPage(1);
            }}
            allowDeselect={false}
            w={{ base: '100%', sm: 180 }}
          />
        </Group>
      </Box>

      <Stack gap="md" p="md">
        <Paper withBorder radius="md" p={0} bg="white" style={{ overflow: 'hidden' }}>
          <Table.ScrollContainer minWidth={560}>
            <Table highlightOnHover verticalSpacing="sm" horizontalSpacing="md">
              <Table.Thead bg="gray.0">
                <Table.Tr>
                  <Table.Th>{t('users.column.name')}</Table.Th>
                  <Table.Th>{t('users.column.roles')}</Table.Th>
                  <Table.Th visibleFrom="sm">{t('users.column.access')}</Table.Th>
                  <Table.Th>{t('users.column.status')}</Table.Th>
                  <Table.Th visibleFrom="md">{t('users.column.created')}</Table.Th>
                  <Table.Th w={56}>
                    <VisuallyHidden>{t('users.column.actions')}</VisuallyHidden>
                  </Table.Th>
                </Table.Tr>
              </Table.Thead>
              <TableBody
                colSpan={6}
                isLoading={users.isLoading}
                isError={users.isError}
                isForbidden={isForbidden(users.error)}
                isEmpty={results.length === 0}
                onRetry={() => users.refetch()}
                empty={
                  isFiltered
                    ? {
                        title: t('users.noMatch.title'),
                        description: t('users.noMatch.description'),
                        actionLabel: t('users.noMatch.reset'),
                        onAction: resetFilters,
                      }
                    : {
                        title: t('users.empty.title'),
                        description: t('users.empty.description'),
                        actionLabel: canCreate ? t('users.add') : undefined,
                        onAction: canCreate
                          ? () => navigate(routes.userManagement.addUser)
                          : undefined,
                      }
                }
              >
                {results.map((user) => {
                  const names = user.accessRoleIds
                    .map((id) => roleName.get(id) ?? '')
                    .filter(Boolean);
                  return (
                    <Table.Tr
                      key={user.id}
                      onClick={() => openUser(user)}
                      onKeyDown={(event) => {
                        if (
                          event.target === event.currentTarget &&
                          (event.key === 'Enter' || event.key === ' ')
                        ) {
                          event.preventDefault();
                          openUser(user);
                        }
                      }}
                      tabIndex={0}
                      aria-label={t('users.openDetails', { name: user.name || user.email })}
                      style={{ cursor: 'pointer' }}
                    >
                      <Table.Td>
                        <Group gap="sm" wrap="nowrap">
                          <Avatar color="primary" variant="light" radius="xl" size={38}>
                            {initialsOf(user.name || user.email)}
                          </Avatar>
                          <div style={{ minWidth: 0 }}>
                            <Text fw={600} size="sm" truncate>
                              {user.name || t('common.unnamed')}
                            </Text>
                            <Text size="xs" c="dimmed" truncate>
                              {user.email}
                            </Text>
                          </div>
                        </Group>
                      </Table.Td>
                      <Table.Td>
                        {names.length === 0 ? (
                          <Text size="sm" c="dimmed">
                            {t('users.noRole')}
                          </Text>
                        ) : (
                          <Group gap={4}>
                            {names.slice(0, MAX_VISIBLE_ROLES).map((name) => (
                              <Badge key={name} variant="light" color="primary" {...pillProps}>
                                {name}
                              </Badge>
                            ))}
                            {names.length > MAX_VISIBLE_ROLES && (
                              <Button
                                variant="subtle"
                                size="compact-xs"
                                onClick={(event) => {
                                  event.stopPropagation();
                                  openUser(user);
                                }}
                              >
                                {t('users.moreRoles', { count: names.length - MAX_VISIBLE_ROLES })}
                              </Button>
                            )}
                          </Group>
                        )}
                      </Table.Td>
                      <Table.Td visibleFrom="sm">
                        <AccessLevelBadge level={accessLevelOf(user, allRoles)} />
                      </Table.Td>
                      <Table.Td>
                        <StatusBadge active={user.isActive} />
                      </Table.Td>
                      <Table.Td visibleFrom="md">
                        <Text size="sm">{formatDay(user.createdAt)}</Text>
                      </Table.Td>
                      <Table.Td>
                        {canUsers('update') && (
                          <Menu position="bottom-end" shadow="md" width={200}>
                            <Menu.Target>
                              <ActionIcon
                                onClick={(event) => event.stopPropagation()}
                                variant="subtle"
                                color="gray"
                                aria-label={t('users.actionsLabel', {
                                  name: user.name || user.email,
                                })}
                              >
                                <IconDots size={18} />
                              </ActionIcon>
                            </Menu.Target>
                            <Menu.Dropdown>
                              <Menu.Item
                                leftSection={<IconEdit size={16} />}
                                onClick={() =>
                                  navigate(
                                    routes.userManagement.editUser.replace(':userId', user.id),
                                    {
                                      state: { user },
                                    }
                                  )
                                }
                              >
                                {t('users.menu.edit')}
                              </Menu.Item>
                              <Menu.Item
                                leftSection={
                                  user.isActive ? (
                                    <IconPlayerPause size={16} />
                                  ) : (
                                    <IconPlayerPlay size={16} />
                                  )
                                }
                                onClick={() => toggle(user)}
                              >
                                {user.isActive
                                  ? t('users.menu.deactivate')
                                  : t('users.menu.activate')}
                              </Menu.Item>
                            </Menu.Dropdown>
                          </Menu>
                        )}
                      </Table.Td>
                    </Table.Tr>
                  );
                })}
              </TableBody>
            </Table>
          </Table.ScrollContainer>
        </Paper>

        {filtered.length > 0 && (
          <Group justify="space-between" wrap="wrap">
            <Text size="xs" c="dimmed">
              {t('users.pagination', { from, to, total: filtered.length })}
            </Text>
            {filtered.length > PAGE_SIZE && (
              <Pagination
                total={totalPages}
                value={currentPage}
                onChange={setPage}
                size="sm"
                color="primary"
              />
            )}
          </Group>
        )}

        {total > everyone.length && (
          <Text size="xs" c="dimmed">
            {t('users.truncated', { shown: everyone.length, total })}
          </Text>
        )}
        <DeactivateUserModal
          opened={pending !== null}
          name={pending?.name || pending?.email || ''}
          blocked={blocked}
          isPending={setActive.isPending}
          onClose={() => setPending(null)}
          onConfirm={() => pending && setActive.mutate({ user: pending, isActive: false })}
        />
      </Stack>
    </Paper>
  );
}

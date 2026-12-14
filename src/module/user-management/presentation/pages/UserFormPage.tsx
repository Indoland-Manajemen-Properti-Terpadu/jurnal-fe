import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  Badge,
  Box,
  Button,
  Grid,
  Group,
  Skeleton,
  Stack,
  Switch,
  Text,
  TextInput,
} from '@mantine/core';
import {
  IconArrowLeft,
  IconEdit,
  IconInfoCircle,
  IconShieldLock,
  IconUser,
  IconUserCheck,
} from '@tabler/icons-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { AppShellLayout } from '@/components/AppShellLayout';
import { EmptyState } from '@/components/EmptyState';
import { ModuleHeader } from '@/components/ModuleHeader/ModuleHeader';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import { combineRoles } from '@/module/user-management/domain/grantRules';
import {
  deactivateBlockReason,
  isPasswordValid,
  removesLastSuperAdmin,
} from '@/module/user-management/domain/userRules';
import type { ManagedUser } from '@/module/user-management/domain/userTypes';
import { DeactivateUserModal } from '@/module/user-management/presentation/components/DeactivateUserModal';
import { FormCard } from '@/module/user-management/presentation/components/FormCard';
import { RolePicker } from '@/module/user-management/presentation/components/RolePicker';
import { RoleSummaryCard } from '@/module/user-management/presentation/components/RoleSummaryCard';
import { ReadOnlyField } from '@/module/user-management/presentation/components/ReadOnlyField';
import { StatusBadge } from '@/module/user-management/presentation/components/StatusBadge';
import { UserPasswordCard } from '@/module/user-management/presentation/components/UserPasswordCard';
import { UnsavedChangesGuard } from '@/components/UnsavedChangesGuard';
import { useMyGrants, useMyId } from '@/module/user-management/presentation/hooks/useMyGrants';
import { useRoleMenus } from '@/module/user-management/presentation/hooks/useRoleMenus';
import { useRoles } from '@/module/user-management/presentation/hooks/useRoles';
import {
  useCreateUser,
  useUpdateUser,
} from '@/module/user-management/presentation/hooks/useUserMutations';
import { useUsers } from '@/module/user-management/presentation/hooks/useUsers';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SITE_USERS_LIMIT = 100;

const sameIds = (a: string[], b: string[]) =>
  a.length === b.length && [...a].sort().join() === [...b].sort().join();

export default function UserFormPage({ mode }: Readonly<{ mode: 'add' | 'edit' | 'view' }>) {
  const { t } = useTranslation('userManagement');
  const navigate = useNavigate();
  const { userId } = useParams<{ userId: string }>();
  const location = useLocation();
  const { grants, canUsers } = useMyGrants();
  const { data: myId } = useMyId();
  const roles = useRoles();
  const menus = useRoleMenus();
  const siteUsers = useUsers({ page: 1, limit: SITE_USERS_LIMIT }, { enabled: mode !== 'add' });

  // The list passes the row along; opening the link directly falls back to the first users page.
  const passed = (location.state as { user?: ManagedUser } | null)?.user;
  const user: ManagedUser | undefined =
    mode !== 'add'
      ? (passed ?? siteUsers.data?.results.find((item) => item.id === userId))
      : undefined;

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [roleIds, setRoleIds] = useState<string[]>([]);
  const [isActive, setIsActive] = useState(true);
  const [password, setPassword] = useState('');
  const [resetPassword, setResetPassword] = useState(false);
  const [touched, setTouched] = useState(false);
  const [confirmingOff, setConfirmingOff] = useState(false);
  const [loaded, setLoaded] = useState(mode === 'add');
  const isReadOnly = mode === 'view';
  const isEdit = mode === 'edit';
  const leaving = useRef(false);

  useEffect(() => {
    if (loaded || !user) return;
    setName(user.name);
    setEmail(user.email);
    setRoleIds(user.accessRoleIds);
    setIsActive(user.isActive);
    setLoaded(true);
  }, [loaded, user]);

  const goBack = () => {
    leaving.current = true;
    navigate(routes.userManagement.main);
  };
  const create = useCreateUser(goBack);
  const update = useUpdateUser(userId ?? '', goBack);
  const saving = create.isPending || update.isPending;

  const allRoles = useMemo(() => roles.data ?? [], [roles.data]);
  const selectedRoles = allRoles.filter((role) => roleIds.includes(role.id));
  const effective = useMemo(() => combineRoles(selectedRoles), [selectedRoles]);

  const errors = {
    name: name.trim() === '' ? t('userForm.nameRequired') : undefined,
    email: EMAIL_PATTERN.test(email.trim()) ? undefined : t('userForm.emailInvalid'),
    roles: roleIds.length === 0 ? t('userForm.accessRequired') : undefined,
    password:
      (mode === 'add' || resetPassword) && !isPasswordValid(password)
        ? t('userForm.ruleLength')
        : undefined,
  };
  const invalid = Boolean(errors.name || errors.email || errors.roles || errors.password);
  const show = (message?: string) => (touched ? message : undefined);

  const sitePeople = siteUsers.data?.results ?? [];
  const offBlock =
    isEdit && user
      ? deactivateBlockReason({ user, currentUserId: myId, roles: allRoles, siteUsers: sitePeople })
      : null;
  const lastSuperAdminLost =
    isEdit && user
      ? removesLastSuperAdmin({
          user,
          nextRoleIds: roleIds,
          roles: allRoles,
          siteUsers: sitePeople,
        })
      : false;

  const dirty =
    mode === 'add'
      ? name !== '' || email !== '' || roleIds.length > 0 || password !== ''
      : mode === 'edit' &&
        user !== undefined &&
        (name !== user.name ||
          email !== user.email ||
          isActive !== user.isActive ||
          !sameIds(roleIds, user.accessRoleIds) ||
          (resetPassword && password !== ''));

  const submit = () => {
    if (mode === 'add') {
      create.mutate({ name: name.trim(), email: email.trim(), password, accessRoleIds: roleIds });
      return;
    }
    if (!user) return;
    update.mutate({
      ...(name !== user.name && { name: name.trim() }),
      ...(email !== user.email && { email: email.trim() }),
      ...(isActive !== user.isActive && { isActive }),
      ...(!sameIds(roleIds, user.accessRoleIds) && { accessRoleIds: roleIds }),
      ...(resetPassword && password !== '' && { password }),
    });
  };

  const save = () => {
    if (isReadOnly) return;
    setTouched(true);
    if (invalid || lastSuperAdminLost || (mode === 'edit' && !dirty)) return;
    if (mode === 'edit' && user?.isActive && !isActive) {
      setConfirmingOff(true);
      return;
    }
    submit();
  };

  let body;
  if (mode !== 'add' && !user && !siteUsers.isLoading) {
    body = (
      <EmptyState
        title={t('userForm.notFoundTitle')}
        description={t('userForm.notFoundDescription')}
        actionLabel={t('common.back')}
        onAction={() => navigate(routes.userManagement.main)}
      />
    );
  } else if (!loaded) {
    body = <Skeleton height={320} radius="md" />;
  } else {
    body = (
      <Grid gutter="lg" align="flex-start">
        <Grid.Col span={{ base: 12, lg: 8 }}>
          <Stack gap="lg">
            <FormCard
              icon={IconUser}
              title={t('userForm.detailsTitle')}
              subtitle={t(isReadOnly ? 'userForm.detailsViewSubtitle' : 'userForm.detailsSubtitle')}
            >
              {isReadOnly ? (
                <Stack gap="md">
                  <ReadOnlyField label={t('userForm.name')} value={name} />
                  <ReadOnlyField label={t('userForm.email')} value={email} />
                </Stack>
              ) : (
                <>
                  <TextInput
                    label={t('userForm.name')}
                    placeholder={t('userForm.namePlaceholder')}
                    withAsterisk
                    value={name}
                    onChange={(event) => setName(event.currentTarget.value)}
                    error={show(errors.name)}
                  />
                  <TextInput
                    label={t('userForm.email')}
                    placeholder={t('userForm.emailPlaceholder')}
                    type="email"
                    withAsterisk
                    value={email}
                    onChange={(event) => setEmail(event.currentTarget.value)}
                    error={show(errors.email)}
                  />
                </>
              )}
            </FormCard>

            <FormCard
              icon={IconShieldLock}
              title={t('userForm.accessTitle')}
              subtitle={t(isReadOnly ? 'userForm.accessViewSubtitle' : 'userForm.accessSubtitle')}
            >
              {isReadOnly ? (
                selectedRoles.length > 0 ? (
                  <Group gap="xs">
                    {selectedRoles.map((role) => (
                      <Badge key={role.id} variant="light" color="primary" size="md">
                        {role.name}
                      </Badge>
                    ))}
                  </Group>
                ) : (
                  <Text size="sm" c="dimmed">
                    {t('users.noRole')}
                  </Text>
                )
              ) : (
                <RolePicker
                  roles={allRoles}
                  selected={roleIds}
                  held={user?.accessRoleIds ?? []}
                  grants={grants}
                  error={show(errors.roles)}
                  onChange={setRoleIds}
                />
              )}
              {lastSuperAdminLost && (
                <Alert color="yellow" variant="light" icon={<IconInfoCircle size={18} />}>
                  {t('userForm.removesLastSuperAdmin')}
                </Alert>
              )}
            </FormCard>

            {mode !== 'view' && (
              <UserPasswordCard
                mode={mode}
                password={password}
                resetPassword={resetPassword}
                error={show(errors.password)}
                onPasswordChange={setPassword}
                onResetPasswordChange={(value) => {
                  setResetPassword(value);
                  setPassword('');
                }}
              />
            )}

            {(isEdit || isReadOnly) && (
              <FormCard
                icon={IconUserCheck}
                title={t('userForm.statusTitle')}
                subtitle={t('userForm.statusSubtitle')}
              >
                {isReadOnly ? (
                  <Group gap="sm" align="center">
                    <StatusBadge active={isActive} />
                    <Text size="sm" c="dimmed">
                      {t('userForm.statusHelp')}
                    </Text>
                  </Group>
                ) : (
                  <Switch
                    label={t('userForm.statusLabel')}
                    description={
                      offBlock ? t(`users.blocked.${offBlock}`) : t('userForm.statusHelp')
                    }
                    checked={isActive}
                    disabled={Boolean(offBlock) && isActive}
                    onChange={(event) => setIsActive(event.currentTarget.checked)}
                  />
                )}
              </FormCard>
            )}

            {!isReadOnly && (
              <>
                <Group justify="flex-end">
                  <Button
                    variant="default"
                    onClick={() => navigate(routes.userManagement.main)}
                    disabled={saving}
                  >
                    {t('common.cancel')}
                  </Button>
                  <Button onClick={save} loading={saving} disabled={mode === 'edit' && !dirty}>
                    {saving
                      ? t('userForm.saving')
                      : t(mode === 'add' ? 'userForm.create' : 'userForm.update')}
                  </Button>
                </Group>
                {mode === 'edit' && !dirty && (
                  <Text size="xs" c="dimmed" ta="right">
                    {t('userForm.unchanged')}
                  </Text>
                )}
              </>
            )}
          </Stack>
        </Grid.Col>
        <Grid.Col span={{ base: 12, lg: 4 }}>
          <Box pos={{ lg: 'sticky' }} top={20}>
            <RoleSummaryCard
              title={t('userForm.effectiveTitle')}
              subtitle={t('userForm.effectiveSubtitle')}
              emptyText={t('userForm.effectiveEmpty')}
              menus={menus.data ?? []}
              permissions={effective}
            />
          </Box>
        </Grid.Col>
      </Grid>
    );
  }

  const titleKey = mode === 'add' ? 'addTitle' : mode === 'edit' ? 'editTitle' : 'viewTitle';
  const descriptionKey =
    mode === 'add' ? 'addDescription' : mode === 'edit' ? 'editDescription' : 'viewDescription';

  return (
    <AppShellLayout>
      <Box p={{ base: 'md', sm: 'xl' }}>
        <Stack gap="lg">
          <ModuleHeader
            icon={IconUser}
            title={t(`userForm.${titleKey}`)}
            description={t(`userForm.${descriptionKey}`)}
            breadcrumbs={[
              { label: t('userForm.crumbRoot'), to: routes.userManagement.main },
              {
                label: user?.name || t(`userForm.${titleKey}`),
              },
            ]}
            actions={
              <Group gap="xs">
                <Button
                  variant="default"
                  leftSection={<IconArrowLeft size={16} />}
                  onClick={() => navigate(routes.userManagement.main)}
                >
                  {t('common.back')}
                </Button>
                {isReadOnly && user && canUsers('update') && (
                  <Button
                    leftSection={<IconEdit size={16} />}
                    onClick={() =>
                      navigate(routes.userManagement.editUser.replace(':userId', user.id), {
                        state: { user },
                      })
                    }
                  >
                    {t('users.menu.edit')}
                  </Button>
                )}
              </Group>
            }
          />
          {body}
        </Stack>
      </Box>
      <DeactivateUserModal
        opened={isEdit && confirmingOff}
        name={user?.name || user?.email || ''}
        blocked={null}
        isPending={saving}
        onClose={() => setConfirmingOff(false)}
        onConfirm={() => {
          setConfirmingOff(false);
          submit();
        }}
      />
      <UnsavedChangesGuard
        when={() => dirty && !leaving.current}
        title={t('userForm.leaveTitle')}
        body={t('userForm.leaveBody')}
        leaveLabel={t('userForm.leaveConfirm')}
        stayLabel={t('userForm.leaveStay')}
      />
    </AppShellLayout>
  );
}

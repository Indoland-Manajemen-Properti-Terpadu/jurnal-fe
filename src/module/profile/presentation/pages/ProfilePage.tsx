import {
  Alert,
  Anchor,
  Divider,
  Grid,
  Group,
  NavLink,
  Paper,
  Skeleton,
  Stack,
  ThemeIcon,
} from '@mantine/core';
import {
  IconArrowLeft,
  IconChevronRight,
  IconInfoCircle,
  IconKey,
  IconShieldLock,
  IconUser,
} from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { Fragment } from 'react';
import { EmptyState } from '@/components/EmptyState';
import { useTranslation } from '@/i18n';
import { SettingsLayout } from '@/module/settings';
import { routes } from '@/router/routes';
import { canEditOwnDetails } from '../../domain/access';
import { AccessTab } from '../components/AccessTab';
import { AccountTab } from '../components/AccountTab';
import { IdentityCard } from '../components/IdentityCard';
import { SecurityTab } from '../components/SecurityTab';
import { useGetProfile, useMyAccess, useUpdateProfile } from '../hooks/useProfileQueries';

type ProfileSection = 'account' | 'security' | 'access';

export default function ProfilePage({ section }: Readonly<{ section?: ProfileSection }>) {
  const { t } = useTranslation('profile');
  const profile = useGetProfile();
  const access = useMyAccess();
  const updateProfile = useUpdateProfile();
  const user = profile.data;

  let body;
  if (profile.isError) {
    body = (
      <Paper withBorder radius="lg" bg="white">
        <EmptyState
          title={t('error.title')}
          description={t('error.description')}
          actionLabel={t('error.retry')}
          onAction={() => profile.refetch()}
          color="red"
        />
      </Paper>
    );
  } else if (!user) {
    body = <Skeleton height={280} radius="lg" aria-busy="true" />;
  } else if (!section) {
    const sections = [
      { value: 'account' as const, path: routes.profileAccount, icon: IconUser },
      { value: 'security' as const, path: routes.profileSecurity, icon: IconKey },
      { value: 'access' as const, path: routes.profileAccess, icon: IconShieldLock },
    ];

    body = (
      <Grid gutter="md" align="start">
        <Grid.Col span={{ base: 12, lg: 4, xl: 3.5 }}>
          <IdentityCard user={user} />
        </Grid.Col>
        <Grid.Col span={{ base: 12, lg: 8, xl: 8.5 }}>
          <Paper withBorder radius="lg" bg="white" p={0} style={{ overflow: 'hidden' }}>
            <Stack component="nav" gap={0} aria-label={t('sections.navigationLabel')}>
              {sections.map(({ value, path, icon: SectionIcon }, index) => (
                <Fragment key={value}>
                  <NavLink
                    component={Link}
                    to={path}
                    label={t(`sections.${value}.title`)}
                    description={t(`sections.${value}.description`)}
                    leftSection={
                      <ThemeIcon size={40} radius="md" variant="light" color="primary">
                        <SectionIcon size={20} />
                      </ThemeIcon>
                    }
                    rightSection={<IconChevronRight size={16} />}
                    color="primary"
                    variant="subtle"
                    py="sm"
                    px={{ base: 'md', sm: 'lg' }}
                  />
                  {index < sections.length - 1 && <Divider color="gray.3" />}
                </Fragment>
              ))}
            </Stack>
          </Paper>
        </Grid.Col>
      </Grid>
    );
  } else {
    body = (
      <Stack gap="md">
        {section === 'account' ? (
          <AccountTab
            key={user.id}
            user={user}
            canEdit={canEditOwnDetails(access.data)}
            isSaving={updateProfile.isPending}
            onSubmit={(input) => updateProfile.mutate(input)}
          />
        ) : section === 'security' ? (
          <>
            <Alert color="blue" variant="light" radius="md" icon={<IconInfoCircle size={18} />}>
              {t('security.notice')}
            </Alert>
            <SecurityTab />
          </>
        ) : access.data ? (
          <AccessTab user={user} access={access.data} />
        ) : (
          <Paper withBorder radius="lg" p="md">
            <Skeleton height={240} radius="md" />
          </Paper>
        )}
      </Stack>
    );
  }

  return (
    <SettingsLayout
      title={section ? t(`sections.${section}.title`) : t('header.title')}
      description={section ? t(`sections.${section}.description`) : t('header.description')}
      back={
        section ? (
          <Anchor
            component={Link}
            to={routes.profile}
            size="sm"
            c="dimmed"
            fw={500}
            style={{ alignSelf: 'flex-start' }}
          >
            <Group gap={6} wrap="nowrap">
              <IconArrowLeft size={16} />
              {t('header.title')}
            </Group>
          </Anchor>
        ) : undefined
      }
    >
      {body}
    </SettingsLayout>
  );
}

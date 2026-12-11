import {
  Alert,
  Paper,
  SimpleGrid,
  Stack,
  Table,
  Text,
  ThemeIcon,
  VisuallyHidden,
} from '@mantine/core';
import { IconCheck, IconInfoCircle, IconListCheck, IconShieldLock } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import {
  RIGHT_TYPES,
  rightsOf,
  splitMenus,
  type MyAccess,
  type RightType,
} from '../../domain/access';
import type { Profile } from '../../domain/profile';
import classes from './AccessTab.module.css';
import { SectionCard } from './SectionCard';

type AccessTabProps = {
  user: Profile;
  access: MyAccess;
};

export function AccessTab({ user, access }: Readonly<AccessTabProps>) {
  const { t } = useTranslation('profile');
  const { granted } = splitMenus(access);
  const label = (type: RightType) => t(`access.right.${type}`);

  return (
    <Stack gap="lg">
      {access.isSuperAdmin && (
        <Alert color="blue" variant="light" radius="md" icon={<IconInfoCircle size={18} />}>
          {t('access.superAdminNote')}
        </Alert>
      )}

      {user.roles.length > 0 && (
        <SectionCard
          icon={IconShieldLock}
          title={t('access.rolesTitle')}
          subtitle={t('access.rolesSubtitle')}
        >
          <SimpleGrid cols={{ base: 1, md: 2 }} spacing="md" className={classes.roleGrid}>
            {user.roles.map((role) => {
              const description = role.description.split('\n')[0].trim();
              return (
                <Paper
                  key={role.id}
                  withBorder
                  shadow="none"
                  radius="md"
                  p="lg"
                  bg="white"
                  className={classes.roleCard}
                >
                  <ThemeIcon size={44} radius="md" variant="light" color="primary">
                    <IconShieldLock size={24} stroke={1.6} />
                  </ThemeIcon>
                  <Text size="md" fw={700} c="dark.9" mt="md" lh={1.3}>
                    {role.name}
                  </Text>
                  <Text size="sm" c="gray.7" mt="xs" lh={1.5}>
                    {description || t('access.roleDescriptionEmpty')}
                  </Text>
                </Paper>
              );
            })}
          </SimpleGrid>
        </SectionCard>
      )}

      {!access.isSuperAdmin && user.roles.length === 0 && (
        <SectionCard
          icon={IconShieldLock}
          title={t('access.rolesTitle')}
          subtitle={t('access.rolesSubtitle')}
        >
          <Text size="sm" c="dimmed">
            {t('access.rolesEmpty')}
          </Text>
        </SectionCard>
      )}

      <SectionCard
        icon={IconListCheck}
        title={t('access.menusTitle')}
        subtitle={t('access.menusSubtitle', { count: granted.length })}
      >
        {granted.length === 0 ? (
          <Text size="sm" c="dimmed">
            {t('access.menusEmpty')}
          </Text>
        ) : (
          <Paper
            withBorder
            shadow="none"
            radius="md"
            bg="white"
            p={0}
            style={{ overflow: 'hidden' }}
          >
            <Table.ScrollContainer minWidth={420}>
              <Table highlightOnHover verticalSpacing="sm" horizontalSpacing="md">
                <Table.Thead bg="gray.0">
                  <Table.Tr>
                    <Table.Th scope="col">{t('access.menu')}</Table.Th>
                    {RIGHT_TYPES.map((type) => (
                      <Table.Th key={type} scope="col" ta="center" w={90}>
                        {label(type)}
                      </Table.Th>
                    ))}
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {granted.map((menu) => {
                    const held = rightsOf(menu);
                    return (
                      <Table.Tr key={menu.menuId}>
                        <Table.Td>
                          <Text size="sm" fw={600} c="primary.9">
                            {menu.name}
                          </Text>
                        </Table.Td>
                        {RIGHT_TYPES.map((type) => (
                          <Table.Td key={type} ta="center">
                            {access.isSuperAdmin || held.includes(type) ? (
                              <ThemeIcon
                                size={22}
                                radius="xl"
                                variant="filled"
                                color="green"
                                style={{
                                  backgroundColor: 'var(--jurnal-color-success)',
                                  color: 'var(--mantine-color-white)',
                                }}
                              >
                                <IconCheck size={14} />
                                <VisuallyHidden>
                                  {t('access.hasRight', { menu: menu.name, action: label(type) })}
                                </VisuallyHidden>
                              </ThemeIcon>
                            ) : (
                              <Text span c="dimmed" aria-hidden="true">
                                –
                              </Text>
                            )}
                            {!access.isSuperAdmin && !held.includes(type) && (
                              <VisuallyHidden>
                                {t('access.noRight', { menu: menu.name, action: label(type) })}
                              </VisuallyHidden>
                            )}
                          </Table.Td>
                        ))}
                      </Table.Tr>
                    );
                  })}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Paper>
        )}
      </SectionCard>
    </Stack>
  );
}

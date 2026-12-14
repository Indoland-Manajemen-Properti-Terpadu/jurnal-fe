import {
  Avatar,
  Box,
  Button,
  Divider,
  Group,
  Paper,
  Popover,
  ScrollArea,
  Stack,
  Text,
  Title,
  Tooltip,
} from '@mantine/core';
import { useTranslation } from '@/i18n';
import { formatDate, initialsOf, type Profile } from '../../domain/profile';

export function IdentityCard({ user }: Readonly<{ user: Profile }>) {
  const { t, currentLanguage } = useTranslation('profile');
  const roleNames = user.roles.map((role) => role.name);
  const primaryRole = roleNames.length
    ? roleNames[0]
    : user.role === 'superadmin'
      ? t('identity.superAdmin')
      : t('identity.noRole');

  return (
    <Paper withBorder radius="lg" bg="white" p={0}>
      <Box p={{ base: 'md', sm: 'lg' }}>
        <Stack gap={6} align="center">
          <Avatar size={64} radius="xl" color="primary" variant="light" fz="xl" fw={700}>
            {initialsOf(user.name)}
          </Avatar>
          <Stack gap={0} align="center" style={{ minWidth: 0, maxWidth: '100%' }}>
            <Title
              order={3}
              fz="lg"
              fw={700}
              c="dark.8"
              ta="center"
              lh={1.15}
              style={{ overflowWrap: 'anywhere' }}
            >
              {user.name || t('identity.defaultName')}
            </Title>
            <Text size="sm" c="dimmed" ta="center" lh={1.25} style={{ overflowWrap: 'anywhere' }}>
              {user.email}
            </Text>
          </Stack>
        </Stack>
      </Box>
      <Divider color="gray.3" />
      <Box p={{ base: 'md', sm: 'lg' }}>
        <Stack gap="sm">
          <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
            <Text size="sm" c="dimmed">
              {t('identity.roles')}
            </Text>
            <Stack gap={0} align="flex-end" style={{ minWidth: 0, maxWidth: '70%' }}>
              <Text
                size="sm"
                fw={600}
                ta="right"
                lineClamp={roleNames.length > 1 ? 1 : undefined}
                style={{ overflowWrap: 'anywhere' }}
              >
                {primaryRole}
              </Text>
              {roleNames.length > 1 && (
                <Popover width={280} position="bottom-end" shadow="md" withArrow>
                  <Popover.Target>
                    <Button variant="transparent" size="compact-xs" p={0}>
                      {t('identity.moreRoles', { count: roleNames.length - 1 })}
                    </Button>
                  </Popover.Target>
                  <Popover.Dropdown>
                    <Text size="sm" fw={600} mb="xs">
                      {t('identity.allRoles')}
                    </Text>
                    <ScrollArea.Autosize mah={220} type="auto">
                      <Stack component="ul" gap={6} m={0} pl="md">
                        {roleNames.map((name, index) => (
                          <Text component="li" key={`${index}-${name}`} size="sm">
                            {name}
                          </Text>
                        ))}
                      </Stack>
                    </ScrollArea.Autosize>
                  </Popover.Dropdown>
                </Popover>
              )}
            </Stack>
          </Group>
          <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
            <Text size="sm" c="dimmed">
              {t('identity.joined')}
            </Text>
            <Text size="sm" fw={600} ta="right">
              {formatDate(user.createdAt, currentLanguage)}
            </Text>
          </Group>
          <Group justify="space-between" align="flex-start" wrap="nowrap" gap="sm">
            <Text size="sm" c="dimmed">
              {t('identity.updated')}
            </Text>
            <Tooltip
              label={formatDate(user.updatedAt, currentLanguage, true)}
              disabled={!user.updatedAt}
              withArrow
            >
              <Text
                component="time"
                dateTime={user.updatedAt}
                tabIndex={user.updatedAt ? 0 : undefined}
                size="sm"
                fw={600}
                ta="right"
              >
                {formatDate(user.updatedAt, currentLanguage)}
              </Text>
            </Tooltip>
          </Group>
        </Stack>
      </Box>
    </Paper>
  );
}

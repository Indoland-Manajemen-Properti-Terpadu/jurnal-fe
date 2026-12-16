import { Box, Group, ScrollArea, Tabs, Text } from '@mantine/core';
import { IconShield, IconUsers } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { AccessRole } from '@/module/user-management/domain/accessRole';
import type { ManagedUser } from '@/module/user-management/domain/userTypes';

const ALL = 'all';

export function UserRoleTabs({
  roles,
  users,
  value,
  onChange,
}: Readonly<{
  roles: AccessRole[];
  users: ManagedUser[];
  value: string | null;
  onChange: (roleId: string | null) => void;
}>) {
  const { t } = useTranslation('userManagement');

  return (
    <Box
      px="md"
      pt="sm"
      pb={6}
      bg="white"
      style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}
    >
      <Tabs
        value={value ?? ALL}
        onChange={(next) => onChange(next === ALL ? null : next)}
        color="primary"
        variant="pills"
        radius="md"
        aria-label={t('users.filterRole')}
      >
        <ScrollArea type="never">
          <Tabs.List style={{ flexWrap: 'nowrap' }}>
            <Tabs.Tab value={ALL}>
              <Group gap={7} wrap="nowrap">
                <IconUsers size={16} />
                <span>{t('users.tabAll', { count: users.length })}</span>
              </Group>
            </Tabs.Tab>
            {roles.map((role) => {
              const count = users.filter((user) => user.accessRoleIds.includes(role.id)).length;
              return (
                <Tabs.Tab key={role.id} value={role.id}>
                  <Group gap={7} wrap="nowrap">
                    <IconShield size={16} />
                    <span>{role.name}</span>
                    <Text span size="xs" fw={600} c={value === role.id ? 'white' : 'dimmed'}>
                      ({count})
                    </Text>
                  </Group>
                </Tabs.Tab>
              );
            })}
          </Tabs.List>
        </ScrollArea>
      </Tabs>
    </Box>
  );
}

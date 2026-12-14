import { ReactNode } from 'react';
import { Box, Group, Stack } from '@mantine/core';
import { IconSettings } from '@tabler/icons-react';
import { useLocation } from 'react-router-dom';
import { AppShellLayout } from '@/components/AppShellLayout';
import { ModuleHeader } from '@/components/ModuleHeader/ModuleHeader';
import { findSettingsEntry } from '@/components/Navbar/settingsMenu';

type SettingsLayoutProps = {
  children: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  back?: ReactNode;
};

/** Settings pages share the app sidebar and use one compact content header. */
export default function SettingsLayout({
  children,
  title,
  description,
  action,
  back,
}: Readonly<SettingsLayoutProps>) {
  const { pathname } = useLocation();
  const entry = findSettingsEntry(pathname);
  return (
    <AppShellLayout>
      <Box p={{ base: 'md', sm: 'lg' }} w="100%">
        <Stack gap="md">
          {back && <Group>{back}</Group>}
          <ModuleHeader
            icon={entry?.item.icon ?? IconSettings}
            title={title}
            description={description ?? ''}
            actions={action}
            compact
          />
          {children}
        </Stack>
      </Box>
    </AppShellLayout>
  );
}

import type { ReactNode } from 'react';
import { Box, Button, Stack } from '@mantine/core';
import { IconArrowLeft, type Icon } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { AppShellLayout } from '@/components/AppShellLayout';
import { ModuleHeader } from '@/components/ModuleHeader/ModuleHeader';
import { useDashboardConfig } from '@/module/purchases/presentation/hooks/useDashboard';

interface PageFrameProps {
  icon: Icon;
  title: ReactNode;
  description: ReactNode;
  /** Where the back button leads; omit on the hub. */
  backTo?: string;
  backLabel?: string;
  backOutside?: boolean;
  actions?: ReactNode;
  children: ReactNode;
  dashboard?: boolean;
}

/** The shell every purchasing page shares: Standard A/B wrapper plus the module header. */
export const PageFrame = ({
  icon,
  title,
  description,
  backTo,
  backLabel,
  backOutside,
  actions,
  children,
  dashboard,
}: Readonly<PageFrameProps>) => {
  const navigate = useNavigate();
  useDashboardConfig();
  return (
    <AppShellLayout>
      <Box p={dashboard ? { base: 'md', sm: 'lg' } : { base: 'md', sm: 'xl' }}>
        <Stack gap="lg">
          {backTo && backOutside && (
            <Button
              variant="subtle"
              color="dark"
              size="sm"
              leftSection={<IconArrowLeft size={16} />}
              onClick={() => navigate(backTo)}
              style={{ alignSelf: 'flex-start', paddingInline: 0 }}
            >
              {backLabel}
            </Button>
          )}
          <ModuleHeader
            icon={icon}
            title={title}
            description={description}
            actions={
              <>
                {backTo && !backOutside && (
                  <Button
                    variant="default"
                    radius="md"
                    leftSection={<IconArrowLeft size={16} />}
                    onClick={() => navigate(backTo)}
                  >
                    {backLabel}
                  </Button>
                )}
                {actions}
              </>
            }
          />
          {children}
        </Stack>
      </Box>
    </AppShellLayout>
  );
};

import { Box, Group, Paper, Text, ThemeIcon } from '@mantine/core';
import type { TablerIcon } from '@tabler/icons-react';

export default function ExpenseInfoCard({
  title,
  icon: Icon,
  description,
  children,
  contentPadding = true,
  headerAction,
}: Readonly<{
  title: string;
  icon: TablerIcon;
  description?: string;
  children: React.ReactNode;
  contentPadding?: boolean;
  headerAction?: React.ReactNode;
}>) {
  return (
    <Paper withBorder radius="md" p={0} bg="white" style={{ overflow: 'hidden' }}>
      <Box
        p={{ base: 'md', sm: 'lg' }}
        style={{ borderBottom: '1px solid var(--mantine-color-default-border)' }}
      >
        <Group gap="sm" align="flex-start" wrap="nowrap">
          <ThemeIcon
            size={34}
            radius="md"
            variant="light"
            color="primary"
            style={{ flexShrink: 0 }}
          >
            <Icon size={18} />
          </ThemeIcon>
          <div style={{ minWidth: 0, flex: 1 }}>
            <Text fw={700} size="sm">
              {title}
            </Text>
            {description && (
              <Text size="xs" c="dimmed" mt={2}>
                {description}
              </Text>
            )}
          </div>
          {headerAction}
        </Group>
      </Box>
      <Box p={contentPadding ? { base: 'md', sm: 'lg' } : 0}>{children}</Box>
    </Paper>
  );
}

import { Box, Divider, Group, Paper, Text, ThemeIcon } from '@mantine/core';
import type { TablerIcon } from '@tabler/icons-react';

export default function ExpenseFormSectionCard({
  icon: Icon,
  title,
  description,
  rightSection,
  bodyPadding = 'md',
  children,
}: Readonly<{
  icon: TablerIcon;
  title: string;
  description: string;
  rightSection?: React.ReactNode;
  bodyPadding?: 'md' | 0;
  children: React.ReactNode;
}>) {
  return (
    <Paper withBorder radius="lg" p={0} bg="white">
      <Group justify="space-between" gap="md" align="center" p="md" wrap="wrap">
        <Group gap="sm" align="center" wrap="nowrap">
          <ThemeIcon size={38} radius="md" variant="light" color="primary">
            <Icon size={19} />
          </ThemeIcon>
          <Box>
            <Text fw={700} size="xs" style={{ textTransform: 'uppercase' }}>
              {title}
            </Text>
            <Text size="sm" c="dimmed" mt={2}>
              {description}
            </Text>
          </Box>
        </Group>
        {rightSection}
      </Group>
      <Divider />
      <Box p={bodyPadding}>{children}</Box>
    </Paper>
  );
}

import { Box, Divider, Group, Paper, Text, ThemeIcon } from '@mantine/core';
import type { TablerIcon } from '@tabler/icons-react';

export default function ExpenseFormSectionCard({
  icon: Icon,
  title,
  description,
  children,
}: Readonly<{
  icon: TablerIcon;
  title: string;
  description: string;
  children: React.ReactNode;
}>) {
  return (
    <Paper withBorder radius="lg" p={0} bg="white">
      <Group gap="sm" align="center" p="md">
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
      <Divider />
      <Box p="md">{children}</Box>
    </Paper>
  );
}

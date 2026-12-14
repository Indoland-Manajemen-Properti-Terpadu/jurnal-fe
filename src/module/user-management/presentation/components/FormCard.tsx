import { Box, Group, Paper, Stack, Text, ThemeIcon } from '@mantine/core';
import type { Icon } from '@tabler/icons-react';
import type { ReactNode } from 'react';

type Props = {
  icon: Icon;
  title: string;
  subtitle: string;
  children: ReactNode;
};

/** Standard B section card: icon orb, bold title, dimmed subtitle, then the fields. */
export function FormCard({ icon: CardIcon, title, subtitle, children }: Readonly<Props>) {
  return (
    <Paper withBorder radius="md" p={0} bg="white" shadow="xs" style={{ overflow: 'hidden' }}>
      <Group
        gap="sm"
        wrap="nowrap"
        align="flex-start"
        px="lg"
        py="md"
        style={{ borderBottom: '1px solid var(--mantine-color-gray-3)' }}
      >
        <ThemeIcon size={36} radius="md" variant="light" color="primary">
          <CardIcon size={20} />
        </ThemeIcon>
        <Box>
          <Text fw={600} fz={15}>
            {title}
          </Text>
          <Text fz={12} c="dimmed">
            {subtitle}
          </Text>
        </Box>
      </Group>
      <Stack gap="md" p="lg">
        {children}
      </Stack>
    </Paper>
  );
}

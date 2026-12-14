import { Stack, Text } from '@mantine/core';

export function ReadOnlyField({
  label,
  value,
}: Readonly<{ label: string; value: string | null | undefined }>) {
  const displayValue = value?.trim() || '—';

  return (
    <Stack gap={4}>
      <Text size="xs" fw={600} c="dimmed">
        {label}
      </Text>
      <Text size="sm" c="dark.7" style={{ whiteSpace: 'pre-wrap', overflowWrap: 'anywhere' }}>
        {displayValue}
      </Text>
    </Stack>
  );
}

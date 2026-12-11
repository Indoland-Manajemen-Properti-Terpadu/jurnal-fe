import { Group, Pagination, Text } from '@mantine/core';
import { SETTINGS_PAGE_SIZE } from './SettingsPagination';

export function SettingsPaginationSummary({
  total,
  page,
  onChange,
  showing,
  of,
  noun,
}: Readonly<{
  total: number;
  page: number;
  onChange: (page: number) => void;
  showing: string;
  of: string;
  noun: string;
}>) {
  const from = total === 0 ? 0 : (page - 1) * SETTINGS_PAGE_SIZE + 1;
  const to = Math.min(page * SETTINGS_PAGE_SIZE, total);

  return (
    <Group justify="space-between" align="center" wrap="wrap" gap="sm">
      <Text size="xs" c="dimmed">
        {showing}{' '}
        <Text span fw={600} c="dark.7">
          {from}
        </Text>{' '}
        -{' '}
        <Text span fw={600} c="dark.7">
          {to}
        </Text>{' '}
        {of}{' '}
        <Text span fw={600} c="dark.7">
          {total}
        </Text>{' '}
        {noun}
      </Text>
      {total > SETTINGS_PAGE_SIZE && (
        <Pagination
          total={Math.ceil(total / SETTINGS_PAGE_SIZE)}
          value={page}
          onChange={onChange}
          radius="md"
          size="sm"
          color="primary"
        />
      )}
    </Group>
  );
}

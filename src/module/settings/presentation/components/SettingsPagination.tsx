import { Group, Pagination } from '@mantine/core';

export const SETTINGS_PAGE_SIZE = 10;

export function SettingsPagination({
  total,
  page,
  onChange,
}: Readonly<{ total: number; page: number; onChange: (page: number) => void }>) {
  if (total <= SETTINGS_PAGE_SIZE) {
    return null;
  }
  return (
    <Group justify="flex-end" p="md" style={{ borderTop: '1px solid var(--mantine-color-gray-2)' }}>
      <Pagination total={Math.ceil(total / SETTINGS_PAGE_SIZE)} value={page} onChange={onChange} />
    </Group>
  );
}

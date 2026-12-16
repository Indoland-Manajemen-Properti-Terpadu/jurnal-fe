import { useState } from 'react';
import { Group, Pagination, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';

export function useDashboardPage<T>(items: T[], size: number) {
  const [selected, setPage] = useState(1);
  const pages = Math.ceil(items.length / size);
  const page = Math.min(selected, Math.max(1, pages));
  const offset = (page - 1) * size;
  return {
    rows: items.slice(offset, offset + size),
    setPage,
    pager: { page, pages, offset, size, total: items.length },
  };
}

type PagerProps = {
  page: number;
  pages: number;
  offset: number;
  size: number;
  total: number;
  onChange: (page: number) => void;
};
export function DashboardPager({
  page,
  pages,
  offset,
  size,
  total,
  onChange,
}: Readonly<PagerProps>) {
  const { t } = useTranslation('dashboard');
  if (!total) return null;
  return (
    <Group justify="space-between" gap="xs">
      <Text aria-live="polite" size="xs" c="dimmed">
        {t('pageRange', { start: offset + 1, end: Math.min(offset + size, total), total })}
      </Text>
      {pages > 1 && (
        <Pagination
          size="sm"
          total={pages}
          value={page}
          onChange={onChange}
          siblings={0}
          boundaries={1}
          getItemProps={(value) => ({ 'aria-label': t('pageNumber', { page: value }) })}
          getControlProps={(control) => ({
            'aria-label': t(control === 'previous' ? 'previousPage' : 'nextPage'),
          })}
        />
      )}
    </Group>
  );
}

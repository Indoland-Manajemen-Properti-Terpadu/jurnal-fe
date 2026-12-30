import { Group, Pagination, Select, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import { IMPORT_PAGE_SIZES } from './useImportPaging';

interface ImportPaginationProps {
  page: number;
  pageCount: number;
  size: number;
  from: number;
  to: number;
  total: number;
  onPageChange: (page: number) => void;
  onSizeChange: (size: number) => void;
}

/** Shown once a preview holds more rows than the smallest page. */
export function ImportPagination({
  page,
  pageCount,
  size,
  from,
  to,
  total,
  onPageChange,
  onSizeChange,
}: Readonly<ImportPaginationProps>) {
  const { t } = useTranslation('common');
  if (total <= IMPORT_PAGE_SIZES[0]) return null;

  // held at the bottom of the dialog, so a long page does not hide the controls
  return (
    <Group
      justify="space-between"
      align="center"
      wrap="wrap"
      gap="sm"
      py="xs"
      style={{
        position: 'sticky',
        bottom: 'calc(-1 * var(--mantine-spacing-md))',
        background: 'var(--jurnal-color-surface)',
        zIndex: 4,
      }}
    >
      <Text size="xs" c="dimmed">
        {t('masterImport.showingRows', { from, to, total })}
      </Text>
      <Group gap="md" wrap="wrap">
        <Group gap="xs" wrap="nowrap">
          <Text size="xs" c="dimmed">
            {t('masterImport.rowsPerPage')}
          </Text>
          <Select
            size="xs"
            w={76}
            radius="md"
            aria-label={t('masterImport.rowsPerPage')}
            data={IMPORT_PAGE_SIZES.map(String)}
            value={String(size)}
            onChange={(value) => value && onSizeChange(Number(value))}
            allowDeselect={false}
            comboboxProps={{ withinPortal: true }}
          />
        </Group>
        {pageCount > 1 && (
          <Pagination size="sm" value={page} total={pageCount} onChange={onPageChange} />
        )}
      </Group>
    </Group>
  );
}

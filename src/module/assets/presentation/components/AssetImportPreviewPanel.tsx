import { useMemo, useState } from 'react';
import { Alert, Badge, Button, Group, Paper, ScrollArea, Stack, Table, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { AssetImportPreview, AssetImportRow } from '@/module/assets/domain/assetImport';

type Filter = 'invalid' | 'all';
const PAGE_SIZE = 50;
type StatusBadge = { color: 'orange' | 'gray' | 'teal'; label: string };

interface AssetImportPreviewPanelProps {
  preview: AssetImportPreview;
}

const AssetImportPreviewPanel = ({ preview }: AssetImportPreviewPanelProps) => {
  const { t, currentLanguage } = useTranslation('assetImports');
  const [filter, setFilter] = useState<Filter>('invalid');
  const [page, setPage] = useState(0);
  const displayedRows = useMemo(() => {
    const rows = preview.rows ?? [];
    return filter === 'invalid' ? rows.filter((row) => row.errors.length > 0) : rows;
  }, [filter, preview]);
  const visibleRows = displayedRows.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const pageCount = Math.ceil(displayedRows.length / PAGE_SIZE);
  const currency = useMemo(
    () =>
      new Intl.NumberFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
        style: 'currency',
        currency: 'IDR',
        minimumFractionDigits: preview.precision,
        maximumFractionDigits: preview.precision,
      }),
    [currentLanguage, preview.precision]
  );

  const rowStatus = (row: AssetImportRow): StatusBadge => {
    if (row.status === 'pending') {
      return { color: 'orange', label: t('status_pending') };
    }
    if (row.status === 'fully_depreciated') {
      return { color: 'gray', label: t('status_fully_depreciated') };
    }
    return { color: 'teal', label: t('status_active') };
  };

  return (
    <Stack gap="sm">
      <Group gap="sm">
        <Badge color="dark" variant="filled">
          {t('total', { count: preview.totalRows })}
        </Badge>
        <Badge color="teal" variant="filled">
          {t('valid', { count: preview.validRows })}
        </Badge>
        <Badge color={preview.invalidRows ? 'red' : 'dark'} variant="filled">
          {t('invalid', { count: preview.invalidRows })}
        </Badge>
      </Group>
      <Paper withBorder radius="md" p="sm">
        <Group grow gap="sm">
          <Stack gap={2}>
            <Text size="xs" c="dimmed">
              {t('totalCost')}
            </Text>
            <Text size="sm" fw={600}>
              {currency.format(preview.summary.acquisitionCost)}
            </Text>
          </Stack>
          <Stack gap={2}>
            <Text size="xs" c="dimmed">
              {t('totalAccumulated')}
            </Text>
            <Text size="sm" fw={600}>
              {currency.format(preview.summary.accumulatedDepreciation)}
            </Text>
          </Stack>
          <Stack gap={2}>
            <Text size="xs" c="dimmed">
              {t('totalBookValue')}
            </Text>
            <Text size="sm" fw={600}>
              {currency.format(preview.summary.bookValue)}
            </Text>
          </Stack>
          <Stack gap={2}>
            <Text size="xs" c="dimmed">
              {t('totalCatchUp')}
            </Text>
            <Text size="sm" fw={600}>
              {currency.format(preview.summary.catchUpDepreciation)}
            </Text>
          </Stack>
        </Group>
      </Paper>
      {preview.invalidRows === 0 ? (
        <Alert color="teal">{t('allValid')}</Alert>
      ) : (
        <Alert color="red">
          {t('rowsNeedFix', {
            invalid: preview.invalidRows,
            total: preview.totalRows,
          })}
        </Alert>
      )}
      <Group justify="space-between" align="center">
        <Text fw={700} size="sm">
          {t('previewTitle')}
        </Text>
        <Group gap={6}>
          <Button
            size="xs"
            variant={filter === 'invalid' ? 'light' : 'subtle'}
            onClick={() => {
              setFilter('invalid');
              setPage(0);
            }}
          >
            {t('needsFix', { count: preview.invalidRows })}
          </Button>
          <Button
            size="xs"
            variant={filter === 'all' ? 'light' : 'subtle'}
            onClick={() => {
              setFilter('all');
              setPage(0);
            }}
          >
            {t('allRows', { count: preview.totalRows })}
          </Button>
        </Group>
      </Group>
      <Paper withBorder radius="md" style={{ overflow: 'hidden' }}>
        <ScrollArea.Autosize mah={360} type="auto">
          <Table miw={1100} verticalSpacing="xs" fz="xs" striped>
            <Table.Thead
              bg="var(--jurnal-color-table-header)"
              style={{ position: 'sticky', top: 0, zIndex: 1 }}
            >
              <Table.Tr>
                <Table.Th>{t('row')}</Table.Th>
                <Table.Th>{t('asset')}</Table.Th>
                <Table.Th>{t('category')}</Table.Th>
                <Table.Th ta="right">{t('cost')}</Table.Th>
                <Table.Th ta="right">{t('accumulated')}</Table.Th>
                <Table.Th ta="right">{t('bookValue')}</Table.Th>
                <Table.Th ta="right">{t('catchUp')}</Table.Th>
                <Table.Th>{t('status')}</Table.Th>
                <Table.Th>{t('check')}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {visibleRows.map((row) => {
                const status = rowStatus(row);
                return (
                  <Table.Tr key={row.row} bg={row.errors.length ? 'red.0' : undefined}>
                    <Table.Td>{row.row}</Table.Td>
                    <Table.Td>
                      <Text fw={600}>{row.name || '—'}</Text>
                      <Text size="xs" c="dimmed">
                        {row.code}
                      </Text>
                    </Table.Td>
                    <Table.Td>{row.categoryName || '—'}</Table.Td>
                    <Table.Td ta="right">
                      {row.acquisitionCost === null ? '—' : currency.format(row.acquisitionCost)}
                    </Table.Td>
                    <Table.Td ta="right">{currency.format(row.accumulatedDepreciation)}</Table.Td>
                    <Table.Td ta="right">
                      {row.bookValue === null ? '—' : currency.format(row.bookValue)}
                    </Table.Td>
                    <Table.Td ta="right">{currency.format(row.catchUp)}</Table.Td>
                    <Table.Td>
                      <Badge color={status.color} variant="light">
                        {status.label}
                      </Badge>
                    </Table.Td>
                    <Table.Td>
                      {row.errors.map((item) => (
                        <Text key={`${item.field}-${item.message}`} size="xs" c="red.8">
                          {item.message}
                        </Text>
                      ))}
                      {row.warnings.map((item) => (
                        <Text key={`${item.field}-${item.message}`} size="xs" c="orange.8">
                          {item.message}
                        </Text>
                      ))}
                      {!row.errors.length && !row.warnings.length && (
                        <Badge color="teal" variant="light">
                          {t('rowValid')}
                        </Badge>
                      )}
                    </Table.Td>
                  </Table.Tr>
                );
              })}
              {visibleRows.length === 0 && (
                <Table.Tr>
                  <Table.Td colSpan={9}>
                    <Text ta="center" c="dimmed" py="md">
                      {t('noRows')}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </ScrollArea.Autosize>
      </Paper>
      {pageCount > 1 && (
        <Group justify="space-between">
          <Text size="xs" c="dimmed">
            {t('page', { page: page + 1, pages: pageCount })}
          </Text>
          <Group gap="xs">
            <Button
              size="xs"
              variant="default"
              disabled={page === 0}
              onClick={() => setPage((current) => current - 1)}
            >
              {t('previous')}
            </Button>
            <Button
              size="xs"
              variant="default"
              disabled={page >= pageCount - 1}
              onClick={() => setPage((current) => current + 1)}
            >
              {t('next')}
            </Button>
          </Group>
        </Group>
      )}
    </Stack>
  );
};

export default AssetImportPreviewPanel;

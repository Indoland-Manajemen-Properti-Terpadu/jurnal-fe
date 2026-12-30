import { useState } from 'react';
import {
  Badge,
  Group,
  Paper,
  ScrollArea,
  SegmentedControl,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import { useTranslation } from '@/i18n';
import { formatDay } from '@/module/purchases/presentation/components/shared/format';
import type {
  PurchaseRequestImportFilter,
  PurchaseRequestImportPreview as Preview,
  PurchaseRequestImportRow,
} from '@/module/purchases/domain/purchaseRequestImport';
import { ImportPagination } from '@/components/ui/MasterImport/ImportPagination';
import { IMPORT_PAGE_SIZES } from '@/components/ui/MasterImport/useImportPaging';

interface RequestImportPreviewProps {
  preview: Preview;
  filter: PurchaseRequestImportFilter;
  onFilterChange: (filter: PurchaseRequestImportFilter) => void;
  page: number;
  onPageChange: (page: number) => void;
}

const displayValue = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return '—';
  if (typeof value === 'object') return JSON.stringify(value);
  return String(value);
};

const findColumn = (
  columns: Preview['columns'],
  patterns: RegExp[],
  excluded: RegExp[] = []
): Preview['columns'][number] | undefined =>
  columns.find((column) => {
    const name = `${column.key} ${column.title}`.toLocaleLowerCase();
    return (
      patterns.some((pattern) => pattern.test(name)) &&
      !excluded.some((pattern) => pattern.test(name))
    );
  });

const columnValue = (
  row: PurchaseRequestImportRow,
  columns: Preview['columns'],
  patterns: RegExp[],
  excluded: RegExp[] = []
) => {
  const column = findColumn(columns, patterns, excluded);
  if (column && row.values[column.key] !== undefined) return row.values[column.key];
  return Object.entries(row.values).find(([key]) => {
    const name = key.toLocaleLowerCase();
    return (
      patterns.some((pattern) => pattern.test(name)) &&
      !excluded.some((pattern) => pattern.test(name))
    );
  })?.[1];
};

const hasValue = (value: unknown) => value !== null && value !== undefined && value !== '';

const previewDate = (value: unknown, language: string) => {
  const raw = displayValue(value);
  return /^\d{4}-\d{2}-\d{2}$/.test(raw) ? formatDay(raw, language).replace(/^0(?=\d)/, '') : raw;
};

const itemDisplayName = (value: unknown) => displayValue(value).replace(/^SKU-[^·]+\s*·\s*/i, '');

export const RequestImportPreview = ({
  preview,
  filter,
  onFilterChange,
  page,
  onPageChange,
}: Readonly<RequestImportPreviewProps>) => {
  const { t } = useTranslation('purchases');
  const filteredRows =
    filter === 'invalid' ? preview.rows.filter((row) => row.errors.length > 0) : preview.rows;
  const [size, setSize] = useState(IMPORT_PAGE_SIZES[0]);
  const pageCount = Math.max(1, Math.ceil(filteredRows.length / size));
  const start = (page - 1) * size;
  const rows = filteredRows.slice(start, start + size);
  const canCommit = preview.canImport && preview.invalidRows === 0 && Boolean(preview.previewToken);

  return (
    <Stack gap="sm">
      <Group justify="space-between" align="center" wrap="wrap" gap="md">
        <Text
          size="sm"
          fw={600}
          c={preview.invalidRows > 0 ? 'red.7' : canCommit ? 'green.8' : 'orange.8'}
        >
          {preview.invalidRows > 0
            ? t('requests.import.invalidDescription', {
                count: preview.invalidRows,
                total: preview.totalRows,
              })
            : canCommit
              ? t('requests.import.readyDescription', {
                  count: preview.totalRows,
                  requests: preview.totalRequests,
                })
              : t('requests.import.blockedDescription')}
        </Text>
        {preview.invalidRows > 0 && (
          <SegmentedControl
            size="sm"
            radius="md"
            value={filter}
            onChange={(value) => onFilterChange(value as PurchaseRequestImportFilter)}
            data={[
              {
                label: t('requests.import.filterInvalid', { count: preview.invalidRows }),
                value: 'invalid',
              },
              {
                label: t('requests.import.filterAllCount', { count: preview.totalRows }),
                value: 'all',
              },
            ]}
          />
        )}
      </Group>

      <Paper withBorder radius="md" p={0} style={{ overflow: 'hidden' }}>
        <ScrollArea.Autosize mah={360} type="auto">
          <Table
            verticalSpacing="sm"
            horizontalSpacing="md"
            fz="md"
            style={{ width: '100%', minWidth: 860, tableLayout: 'fixed' }}
          >
            <Table.Thead bg="var(--jurnal-color-table-header)">
              <Table.Tr>
                <Table.Th w="7%" fw={700}>
                  {t('requests.import.rowNumber')}
                </Table.Th>
                <Table.Th w="18%" fw={700}>
                  {t('requests.import.purposeLabel')}
                </Table.Th>
                <Table.Th w="20%" fw={700}>
                  {t('requests.import.dateLabel')}
                </Table.Th>
                <Table.Th w="23%" fw={700}>
                  {t('requests.import.itemLabel')}
                </Table.Th>
                <Table.Th w="8%" fw={700}>
                  {t('requests.import.quantityLabel')}
                </Table.Th>
                <Table.Th w="24%" fw={700}>
                  {t('requests.import.errors')}
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={6} ta="center" py="xl">
                    <Text size="sm" c="dimmed">
                      {t('requests.import.noMatchingRows')}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : (
                rows.map((row) => (
                  <PreviewTableRow key={row.rowNumber} row={row} preview={preview} />
                ))
              )}
            </Table.Tbody>
          </Table>
        </ScrollArea.Autosize>
      </Paper>

      <ImportPagination
        page={page}
        pageCount={pageCount}
        size={size}
        from={start + 1}
        to={start + rows.length}
        total={filteredRows.length}
        onPageChange={onPageChange}
        onSizeChange={(next) => {
          setSize(next);
          onPageChange(1);
        }}
      />
    </Stack>
  );
};

const PreviewTableRow = ({
  row,
  preview,
}: Readonly<{ row: PurchaseRequestImportRow; preview: Preview }>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const purpose = columnValue(row, preview.columns, [/purpose/, /keperluan/]);
  const requestDate = columnValue(row, preview.columns, [
    /request.?date/,
    /tanggal.*permintaan/,
    /tanggal.*request/,
  ]);
  const dateFallback = columnValue(
    row,
    preview.columns,
    [/date/, /tanggal/],
    [/needed/, /required/, /dibutuhkan/]
  );
  const neededDate = columnValue(row, preview.columns, [
    /needed.?date/,
    /required.?date/,
    /dibutuhkan/,
    /tanggal.*dibutuhkan/,
  ]);
  const itemName = columnValue(
    row,
    preview.columns,
    [/product.?name/, /item.?name/, /nama.?barang/, /barang.?jasa/, /product/, /item/, /barang/],
    [/type/, /kind/, /jenis/, /unit/, /satuan/]
  );
  const itemType = columnValue(row, preview.columns, [
    /item.?type/,
    /product.?type/,
    /jenis/,
    /kind/,
    /type/,
  ]);
  const quantity = columnValue(row, preview.columns, [/quantity/, /qty/, /kuantitas/, /jumlah/]);
  const unit = columnValue(row, preview.columns, [/unit/, /satuan/], [/quantity/, /qty/]);
  const quantityText = [quantity, unit].filter(hasValue).map(displayValue).join(' ') || '—';

  return (
    <Table.Tr>
      <Table.Td>{row.rowNumber}</Table.Td>
      <Table.Td>
        <Text size="md">{displayValue(purpose)}</Text>
      </Table.Td>
      <Table.Td>
        <Stack gap={2}>
          <Text size="md">{previewDate(requestDate ?? dateFallback, currentLanguage)}</Text>
          {hasValue(neededDate) && (
            <Text size="sm" c="dimmed">
              {t('requests.import.neededDateLabel', {
                date: previewDate(neededDate, currentLanguage),
              })}
            </Text>
          )}
        </Stack>
      </Table.Td>
      <Table.Td>
        <Stack gap={2}>
          <Text size="md" fw={600}>
            {itemDisplayName(itemName)}
          </Text>
          {hasValue(itemType) && (
            <Text size="sm" c="dimmed">
              {displayValue(itemType)}
            </Text>
          )}
        </Stack>
      </Table.Td>
      <Table.Td>
        <Text size="md">{quantityText}</Text>
      </Table.Td>
      <Table.Td>
        {row.errors.length ? (
          <Stack gap={4}>
            {row.errors.map((error, index) => (
              <Text key={`${error.field}-${index}`} size="sm" c="red.7" lh={1.5}>
                {error.message}
              </Text>
            ))}
          </Stack>
        ) : (
          <Badge color="green" variant="light" radius="sm" size="sm">
            {t('requests.import.rowValid')}
          </Badge>
        )}
      </Table.Td>
    </Table.Tr>
  );
};

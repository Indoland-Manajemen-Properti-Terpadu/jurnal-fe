import { Group, Paper, ScrollArea, SegmentedControl, Stack, Table, Text } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from '@/i18n';
import type { MasterImportPreview } from '@/lib/http/masterImport';
import { ImportPagination } from '@/components/ui/MasterImport/ImportPagination';
import { useImportPaging } from '@/components/ui/MasterImport/useImportPaging';

interface ProductImportPreviewProps {
  preview: MasterImportPreview;
}

const valueText = (value: unknown): string => {
  if (value === null || value === undefined || value === '') return '—';
  return String(value);
};

export function ProductImportPreview({ preview }: Readonly<ProductImportPreviewProps>) {
  const { t } = useTranslation('common');
  const [filter, setFilter] = useState<'invalid' | 'all'>(
    preview.invalidRows > 0 ? 'invalid' : 'all'
  );
  const rows =
    filter === 'invalid' ? preview.rows.filter((row) => row.errors.length > 0) : preview.rows;
  const { visible, setPage, paging } = useImportPaging(rows);

  return (
    <Stack gap="sm">
      <Group justify="space-between" align="center" gap="sm" wrap="wrap">
        <Text size="sm" fw={600} c={preview.invalidRows > 0 ? 'red.7' : 'teal.7'}>
          {preview.invalidRows > 0
            ? t('masterImport.rowsToFix', {
                invalid: preview.invalidRows,
                total: preview.totalRows,
              })
            : t('masterImport.readyToImport')}
        </Text>
        <SegmentedControl
          size="xs"
          value={filter}
          onChange={(value) => {
            setFilter(value as 'invalid' | 'all');
            setPage(1);
          }}
          data={[
            {
              value: 'invalid',
              label: t('masterImport.filterInvalid', { count: preview.invalidRows }),
            },
            {
              value: 'all',
              label: t('masterImport.filterAll', { count: preview.totalRows }),
            },
          ]}
        />
      </Group>
      <Paper withBorder radius="md" style={{ overflow: 'hidden' }}>
        <ScrollArea.Autosize mah={360} type="auto">
          <Table miw={900} verticalSpacing="sm" horizontalSpacing="md" fz="xs">
            <Table.Thead bg="gray.0">
              <Table.Tr>
                <Table.Th>{t('masterImport.colRow')}</Table.Th>
                <Table.Th>{t('masterImport.productColumn')}</Table.Th>
                <Table.Th>{t('masterImport.categoryColumn')}</Table.Th>
                <Table.Th>{t('masterImport.salesPriceColumn')}</Table.Th>
                <Table.Th>{t('masterImport.purchasePriceColumn')}</Table.Th>
                <Table.Th>{t('masterImport.stockColumn')}</Table.Th>
                <Table.Th>{t('masterImport.resultColumn')}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {visible.map((row) => (
                <Table.Tr key={row.rowNumber}>
                  <Table.Td>{row.rowNumber}</Table.Td>
                  <Table.Td>
                    <Text size="xs" fw={700}>
                      {valueText(row.values.name)}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {row.values.sku ? valueText(row.values.sku) : t('masterImport.autoSku')}
                    </Text>
                  </Table.Td>
                  <Table.Td>{valueText(row.values.productCategory)}</Table.Td>
                  <Table.Td>{valueText(row.values.salesPrice)}</Table.Td>
                  <Table.Td>{valueText(row.values.purchasePrice)}</Table.Td>
                  <Table.Td>
                    {row.values.isTracked === true || row.values.isTracked === 'Ya'
                      ? t('masterImport.trackedStock')
                      : t('masterImport.untrackedStock')}
                  </Table.Td>
                  <Table.Td>
                    {row.errors.length > 0 ? (
                      <Stack gap={2}>
                        {row.errors.map((error, index) => (
                          <Text key={`${error.field}-${index}`} size="xs" c="red.7">
                            {error.message}
                          </Text>
                        ))}
                      </Stack>
                    ) : (
                      <Text size="xs" c="teal.7">
                        {t('masterImport.validResult')}
                      </Text>
                    )}
                  </Table.Td>
                </Table.Tr>
              ))}
              {rows.length === 0 && (
                <Table.Tr>
                  <Table.Td colSpan={7} ta="center" c="dimmed">
                    {t('masterImport.noRows')}
                  </Table.Td>
                </Table.Tr>
              )}
            </Table.Tbody>
          </Table>
        </ScrollArea.Autosize>
      </Paper>
      <ImportPagination {...paging} />
    </Stack>
  );
}

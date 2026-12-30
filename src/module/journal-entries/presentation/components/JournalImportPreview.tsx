import { useMemo, useState } from 'react';
import { Alert, Badge, Group, Paper, ScrollArea, Stack, Table, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import { ImportPagination } from '@/components/ui/MasterImport/ImportPagination';
import { IMPORT_PAGE_SIZES } from '@/components/ui/MasterImport/useImportPaging';
import {
  groupJournalImportPages,
  type JournalImportPreview as Preview,
} from '../../domain/journalImport';

interface JournalImportPreviewProps {
  preview: Preview;
  page: number;
  onPageChange: (page: number) => void;
}

export const JournalImportPreview = ({
  preview,
  page,
  onPageChange,
}: JournalImportPreviewProps) => {
  const { t, currentLanguage } = useTranslation('journalEntries');
  const [size, setSize] = useState(IMPORT_PAGE_SIZES[0]);
  const pages = useMemo(() => groupJournalImportPages(preview.rows, size), [preview.rows, size]);
  const before = pages.slice(0, page).reduce((count, rows) => count + rows.length, 0);
  const visible = pages[page] || [];
  const formatter = useMemo(
    () =>
      new Intl.NumberFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
        minimumFractionDigits: preview.precision,
        maximumFractionDigits: preview.precision,
      }),
    [currentLanguage, preview.precision]
  );

  return (
    <Stack gap="sm">
      <Text fw={700}>{t('import.previewTitle')}</Text>
      <Group gap="sm">
        <Badge variant="light" color="gray">
          {t('import.totalRows')}: {preview.totalRows}
        </Badge>
        <Badge variant="light" color="teal">
          {t('import.validRows')}: {preview.validRows}
        </Badge>
        <Badge variant="light" color={preview.invalidRows ? 'red' : 'gray'}>
          {t('import.invalidRows')}: {preview.invalidRows}
        </Badge>
        <Text size="xs" c="dimmed">
          {t('import.transactions', {
            valid: preview.validTransactions,
            total: preview.totalTransactions,
          })}
        </Text>
      </Group>
      {preview.invalidRows > 0 && <Alert color="orange">{t('import.invalidHint')}</Alert>}
      <Paper withBorder radius="md" style={{ overflow: 'hidden' }}>
        <ScrollArea.Autosize mah={420} type="auto">
          <Table miw={900} verticalSpacing="xs" fz="xs" striped>
            <Table.Thead
              bg="var(--jurnal-color-table-header)"
              style={{ position: 'sticky', top: 0, zIndex: 1 }}
            >
              <Table.Tr>
                {(
                  [
                    'row',
                    'group',
                    'date',
                    'account',
                    'description',
                    'debit',
                    'credit',
                    'check',
                  ] as const
                ).map((key) => (
                  <Table.Th key={key}>{t(`import.${key}`)}</Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {visible.map((row, index) => (
                <Table.Tr
                  key={row.row}
                  bg={row.errors.length ? 'red.0' : undefined}
                  style={
                    index === 0 || visible[index - 1].journalCode !== row.journalCode
                      ? { borderTop: '2px solid var(--mantine-color-gray-4)' }
                      : undefined
                  }
                >
                  <Table.Td>{row.row}</Table.Td>
                  <Table.Td fw={600}>{row.journalCode}</Table.Td>
                  <Table.Td>{row.transactionDate}</Table.Td>
                  <Table.Td>{row.accountNumber}</Table.Td>
                  <Table.Td>{row.description || '—'}</Table.Td>
                  <Table.Td ta="right">{formatter.format(row.debit)}</Table.Td>
                  <Table.Td ta="right">{formatter.format(row.credit)}</Table.Td>
                  <Table.Td>
                    {row.errors.length ? (
                      row.errors.map((item) => (
                        <Text key={`${item.field}-${item.message}`} size="xs" c="red.8">
                          {item.message}
                        </Text>
                      ))
                    ) : (
                      <Badge color="teal" variant="light">
                        {t('import.valid')}
                      </Badge>
                    )}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </ScrollArea.Autosize>
      </Paper>
      <ImportPagination
        page={page + 1}
        pageCount={pages.length}
        size={size}
        from={before + 1}
        to={before + visible.length}
        total={preview.rows.length}
        onPageChange={(next) => onPageChange(next - 1)}
        onSizeChange={(next) => {
          setSize(next);
          onPageChange(0);
        }}
      />
    </Stack>
  );
};

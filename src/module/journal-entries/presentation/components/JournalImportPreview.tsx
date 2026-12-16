import { useMemo } from 'react';
import { Alert, Badge, Button, Group, Paper, ScrollArea, Stack, Table, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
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
  const pages = useMemo(() => groupJournalImportPages(preview.rows), [preview.rows]);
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
      {pages.length > 1 && (
        <Group justify="space-between">
          <Text size="xs" c="dimmed">
            {t('import.firstPage', {
              from: visible[0]?.row || 0,
              to: visible.at(-1)?.row || 0,
              total: preview.totalRows,
            })}
          </Text>
          <Group gap="xs">
            <Button
              size="xs"
              variant="default"
              disabled={page === 0}
              onClick={() => onPageChange(page - 1)}
              aria-label={t('import.previous')}
            >
              ‹
            </Button>
            <Text size="xs">
              {page + 1}/{pages.length}
            </Text>
            <Button
              size="xs"
              variant="default"
              disabled={page >= pages.length - 1}
              onClick={() => onPageChange(page + 1)}
              aria-label={t('import.next')}
            >
              ›
            </Button>
          </Group>
        </Group>
      )}
    </Stack>
  );
};

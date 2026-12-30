import { useState } from 'react';
import {
  Badge,
  Group,
  Pagination,
  Paper,
  ScrollArea,
  SegmentedControl,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { OpeningBalanceImportPreview } from '../../domain/openingBalanceImport';

const PAGE_SIZE = 10;

/**
 * What the chosen file holds; it opens on the rows to fix when there are any. Mount it with a new
 * `key` per preview so it starts over.
 */
export function OpeningBalanceImportPreviewTable({
  preview,
}: Readonly<{ preview: OpeningBalanceImportPreview }>) {
  const { t, currentLanguage } = useTranslation('beginningBalances');
  const [page, setPage] = useState(1);
  const [filter, setFilter] = useState<'invalid' | 'all'>(preview.invalidRows ? 'invalid' : 'all');

  const rows =
    filter === 'invalid' ? preview.rows.filter((row) => row.errors.length > 0) : preview.rows;
  const visible = rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const ready =
    preview.canApply && preview.canImport && preview.invalidRows === 0 && !!preview.previewToken;
  const precision = Math.min(Math.max(preview.precision, 0), 20);
  const money = new Intl.NumberFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  });
  /** A zero or empty side is a dash; text the server could not read is shown as the file has it. */
  const amount = (value: number | string | undefined) => {
    if (value === undefined || value === '' || value === 0) return '—';
    return typeof value === 'number' ? money.format(value) : value;
  };
  const summary = () => {
    if (ready) return t('import.ready', { count: preview.validRows });
    if (preview.invalidRows) {
      return t('import.invalid', { count: preview.invalidRows, total: preview.totalRows });
    }
    return t('import.blocked');
  };

  return (
    <Stack gap="md">
      <Group justify="space-between" align="center" wrap="wrap" gap="md">
        <Text size="sm" fw={600} c={ready ? 'green.8' : 'red.7'}>
          {summary()}
        </Text>
        {preview.invalidRows > 0 && (
          <SegmentedControl
            size="sm"
            radius="md"
            value={filter}
            onChange={(value) => {
              setFilter(value as 'invalid' | 'all');
              setPage(1);
            }}
            data={[
              {
                label: t('import.filterInvalid', { count: preview.invalidRows }),
                value: 'invalid',
              },
              { label: t('import.filterAll', { count: preview.totalRows }), value: 'all' },
            ]}
          />
        )}
      </Group>
      <Paper withBorder radius="md" p={0} style={{ overflow: 'hidden' }}>
        <ScrollArea.Autosize mah={360} type="auto">
          <Table
            verticalSpacing="sm"
            horizontalSpacing="md"
            style={{ width: '100%', minWidth: 760, tableLayout: 'fixed' }}
          >
            <Table.Thead bg="var(--jurnal-color-table-header)">
              <Table.Tr>
                <Table.Th fw={700} w="7%">
                  {t('import.row')}
                </Table.Th>
                <Table.Th fw={700} w="34%">
                  {t('import.account')}
                </Table.Th>
                <Table.Th fw={700} w="19%" ta="right">
                  {t('import.debit')}
                </Table.Th>
                <Table.Th fw={700} w="19%" ta="right">
                  {t('import.credit')}
                </Table.Th>
                <Table.Th fw={700} w="21%">
                  {t('import.result')}
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {visible.map((row) => (
                <Table.Tr key={row.rowNumber}>
                  <Table.Td>{row.rowNumber}</Table.Td>
                  <Table.Td>
                    <Text size="sm" fw={600}>
                      {row.values.accountNumber || '—'}
                    </Text>
                  </Table.Td>
                  <Table.Td ta="right">{amount(row.values.debit)}</Table.Td>
                  <Table.Td ta="right">{amount(row.values.credit)}</Table.Td>
                  <Table.Td>
                    {row.errors.length ? (
                      <Stack gap={4}>
                        {row.errors.map((item) => (
                          <Text key={`${item.field}-${item.message}`} size="sm" c="red.7">
                            {item.message}
                          </Text>
                        ))}
                      </Stack>
                    ) : (
                      <Badge color="green" variant="light" radius="sm" tt="none">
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
      {rows.length > PAGE_SIZE && (
        <Group justify="flex-end">
          <Pagination value={page} onChange={setPage} total={Math.ceil(rows.length / PAGE_SIZE)} />
        </Group>
      )}
    </Stack>
  );
}

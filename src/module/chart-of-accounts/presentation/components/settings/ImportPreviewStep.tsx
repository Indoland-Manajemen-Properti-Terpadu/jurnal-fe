import React, { useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Group,
  Paper,
  ScrollArea,
  SegmentedControl,
  SimpleGrid,
  Stack,
  Table,
  Text,
  TextInput,
} from '@mantine/core';
import { IconAlertTriangle, IconCheck, IconChevronLeft, IconSearch } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type {
  ImportFilter,
  ImportPreviewRow,
} from '@/module/chart-of-accounts/domain/importPreview';

interface ImportPreviewStepProps {
  totalRows: number;
  validCount: number;
  invalidCount: number;
  canImport?: boolean;
  rows: ImportPreviewRow[];
  filter: ImportFilter;
  onFilterChange: (filter: ImportFilter) => void;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  isCommitting: boolean;
  onBack: () => void;
  onCommit: () => void;
}

const StatTile = ({ label, value, color }: { label: string; value: number; color: string }) => (
  <Paper withBorder radius="md" p="sm" bg={`${color}.0`}>
    <Text fw={700} fz="xl" c={`${color}.9`} style={{ fontVariantNumeric: 'tabular-nums' }}>
      {value}
    </Text>
    <Text fz="xs" c={`${color}.9`}>
      {label}
    </Text>
  </Paper>
);

/** Step 2 of the import wizard: validation summary, filters and the preview table. */
export const ImportPreviewStep: React.FC<ImportPreviewStepProps> = ({
  totalRows,
  validCount,
  invalidCount,
  canImport = false,
  rows,
  filter,
  onFilterChange,
  searchQuery,
  onSearchChange,
  isCommitting,
  onBack,
  onCommit,
}) => {
  const { t } = useTranslation('chartOfAccounts');
  const [page, setPage] = useState(0);
  useEffect(() => setPage(0), [filter, searchQuery]);
  const totalPages = Math.max(1, Math.ceil(rows.length / 100));
  const visibleRows = rows.slice(page * 100, (page + 1) * 100);

  return (
    <Stack gap="md">
      <SimpleGrid cols={3} spacing="sm">
        <StatTile label={t('settings.import.totalRows')} value={totalRows} color="gray" />
        <StatTile label={t('settings.import.readyCount')} value={validCount} color="teal" />
        <StatTile
          label={t('settings.import.wrongCount')}
          value={invalidCount}
          color={invalidCount > 0 ? 'red' : 'gray'}
        />
      </SimpleGrid>

      <SegmentedControl
        fullWidth
        radius="md"
        value={filter}
        onChange={(val) => onFilterChange(val as ImportFilter)}
        data={[
          { label: t('settings.import.filterAll'), value: 'all' },
          { label: t('settings.import.filterValid', { count: validCount }), value: 'valid' },
          { label: t('settings.import.filterError', { count: invalidCount }), value: 'invalid' },
        ]}
      />

      {invalidCount > 0 && (
        <Alert
          icon={<IconAlertTriangle size={16} />}
          color="orange"
          variant="light"
          radius="md"
          title={t('settings.import.warnTitle')}
        >
          {t('settings.import.warnBody', { wrong: invalidCount, total: totalRows })}
        </Alert>
      )}

      <TextInput
        placeholder={t('settings.import.searchPlaceholder')}
        leftSection={<IconSearch size={15} color="var(--mantine-color-dimmed)" />}
        size="sm"
        value={searchQuery}
        onChange={(e) => onSearchChange(e.currentTarget.value)}
      />

      <Paper withBorder radius="md" style={{ overflow: 'hidden' }}>
        <ScrollArea.Autosize mah={400} type="auto">
          <Table highlightOnHover verticalSpacing="xs" fz="xs" miw={1000}>
            <Table.Thead
              bg="var(--jurnal-color-table-header)"
              style={{ position: 'sticky', top: 0, zIndex: 1 }}
            >
              <Table.Tr>
                <Table.Th>{t('settings.import.colRow')}</Table.Th>
                <Table.Th style={{ minWidth: 220 }}>{t('settings.import.colStatus')}</Table.Th>
                <Table.Th style={{ width: 130 }}>{t('settings.import.colNumber')}</Table.Th>
                <Table.Th>{t('settings.import.colName')}</Table.Th>
                <Table.Th style={{ width: 160 }}>{t('settings.import.colCategory')}</Table.Th>
                <Table.Th>{t('settings.import.colContra')}</Table.Th>
                <Table.Th>{t('settings.import.colTax')}</Table.Th>
                <Table.Th>{t('settings.import.colParent')}</Table.Th>
                <Table.Th>{t('settings.import.colDescription')}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={9} style={{ textAlign: 'center', padding: '24px' }}>
                    <Text size="xs" c="dimmed">
                      {t('settings.import.noMatch')}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : (
                visibleRows.map((row, idx) => (
                  <Table.Tr
                    key={`import-row-${row.item.rowNumber ?? idx}`}
                    style={{
                      backgroundColor: row.isValid ? undefined : 'var(--mantine-color-red-0)',
                    }}
                  >
                    <Table.Td>{row.item.rowNumber ?? '—'}</Table.Td>
                    <Table.Td>
                      <Badge color={row.isValid ? 'teal' : 'red'} size="sm" variant="light">
                        {row.isValid ? t('settings.import.valid') : t('settings.import.error')}
                      </Badge>
                      {!row.isValid && (
                        <Stack gap={2} mt={4}>
                          {(row.errors?.length
                            ? row.errors
                            : row.errorFields || [t('settings.import.invalidFormat')]
                          ).map((message) => (
                            <Text key={message} fz="xs" c="red.7">
                              {message}
                            </Text>
                          ))}
                        </Stack>
                      )}
                    </Table.Td>
                    <Table.Td fw={700} c={row.isValid ? 'dark.8' : 'red.9'}>
                      {row.item.accountNumber || '-'}
                    </Table.Td>
                    <Table.Td>
                      <Text fz="xs" fw={600} c="dark.8">
                        {row.item.name || '-'}
                      </Text>
                    </Table.Td>
                    <Table.Td c="dimmed">
                      {row.item.categoryName || row.item.categoryID || '-'}
                    </Table.Td>
                    <Table.Td>
                      {row.item.isContraText ??
                        (row.item.isContra ? t('settings.import.yes') : t('settings.import.no'))}
                    </Table.Td>
                    <Table.Td>{row.item.defaultTaxName || row.item.defaultTaxText || '—'}</Table.Td>
                    <Table.Td>{row.item.headAccountNumber || '—'}</Table.Td>
                    <Table.Td>{row.item.desc || '—'}</Table.Td>
                  </Table.Tr>
                ))
              )}
            </Table.Tbody>
          </Table>
        </ScrollArea.Autosize>
      </Paper>
      {rows.length > 100 && (
        <Group justify="space-between">
          <Text fz="xs" c="dimmed">
            {t('settings.import.showingFirst', { count: visibleRows.length, total: rows.length })}
          </Text>
          <Group gap="xs">
            <Button
              size="xs"
              variant="default"
              disabled={page === 0}
              onClick={() => setPage(page - 1)}
            >
              {t('settings.import.previous')}
            </Button>
            <Text size="xs">
              {page + 1}/{totalPages}
            </Text>
            <Button
              size="xs"
              variant="default"
              disabled={page >= totalPages - 1}
              onClick={() => setPage(page + 1)}
            >
              {t('settings.import.next')}
            </Button>
          </Group>
        </Group>
      )}

      <Group justify="space-between" align="center" mt="sm">
        <Button
          variant="default"
          radius="md"
          leftSection={<IconChevronLeft size={16} />}
          onClick={onBack}
          disabled={isCommitting}
        >
          {t('settings.import.changeFile')}
        </Button>

        <Button
          color="primary"
          radius="md"
          rightSection={<IconCheck size={16} />}
          onClick={onCommit}
          loading={isCommitting}
          disabled={!canImport || validCount === 0 || invalidCount > 0}
        >
          {t('settings.import.commit', { count: validCount })}
        </Button>
      </Group>
    </Stack>
  );
};

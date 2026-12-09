import React from 'react';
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
import { formatCurrency } from '@/utils/formatCurrency';
import { useTranslation } from '@/i18n';
import type {
  ImportFilter,
  ImportPreviewRow,
} from '@/module/chart-of-accounts/domain/importPreview';

interface ImportPreviewStepProps {
  totalRows: number;
  validCount: number;
  invalidCount: number;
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

      {/* Error Notification Alert */}
      {invalidCount > 0 && (
        <Alert
          icon={<IconAlertTriangle size={16} />}
          color="orange"
          variant="light"
          radius="md"
          title={t('settings.import.warnTitle')}
        >
          {t('settings.import.warnBody', { wrong: invalidCount, valid: validCount })}
        </Alert>
      )}

      {/* Search Filter */}
      <TextInput
        placeholder={t('settings.import.searchPlaceholder')}
        leftSection={<IconSearch size={15} color="var(--mantine-color-dimmed)" />}
        size="sm"
        value={searchQuery}
        onChange={(e) => onSearchChange(e.currentTarget.value)}
      />

      {/* Preview Table */}
      <Paper withBorder radius="md" style={{ overflow: 'hidden' }}>
        <ScrollArea.Autosize mah={320} type="always">
          <Table highlightOnHover verticalSpacing="xs" fz="xs">
            <Table.Thead bg="var(--jurnal-color-table-header)">
              <Table.Tr>
                <Table.Th style={{ width: 130 }}>{t('settings.import.colNumber')}</Table.Th>
                <Table.Th>{t('settings.import.colName')}</Table.Th>
                <Table.Th style={{ width: 160 }}>{t('settings.import.colCategory')}</Table.Th>
                <Table.Th style={{ width: 130, textAlign: 'right' }}>
                  {t('settings.import.colBalance')}
                </Table.Th>
                <Table.Th style={{ width: 120, textAlign: 'center' }}>
                  {t('settings.import.colStatus')}
                </Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.length === 0 ? (
                <Table.Tr>
                  <Table.Td colSpan={5} style={{ textAlign: 'center', padding: '24px' }}>
                    <Text size="xs" c="dimmed">
                      {t('settings.import.noMatch')}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              ) : (
                rows.map((row, idx) => (
                  <Table.Tr
                    key={`import-row-${idx}`}
                    style={{
                      backgroundColor: row.isValid ? undefined : 'var(--mantine-color-red-0)',
                    }}
                  >
                    <Table.Td fw={700} c={row.isValid ? 'dark.8' : 'red.9'}>
                      {row.item.accountNumber || '-'}
                    </Table.Td>
                    <Table.Td>
                      <Text fz="xs" fw={600} c="dark.8">
                        {row.item.name || '-'}
                      </Text>
                      {!row.isValid && (
                        <Text fz="xs" c="red.7">
                          {row.errors && row.errors.length > 0
                            ? row.errors.join(', ')
                            : t('settings.import.invalidFormat')}
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td c="dimmed">
                      {row.item.categoryName || row.item.categoryID || '-'}
                    </Table.Td>
                    <Table.Td style={{ textAlign: 'right' }} fw={600}>
                      {formatCurrency(Number(row.item.amount) || 0)}
                    </Table.Td>
                    <Table.Td style={{ textAlign: 'center' }}>
                      <Badge color={row.isValid ? 'teal' : 'red'} size="sm" variant="light">
                        {row.isValid ? t('settings.import.valid') : t('settings.import.error')}
                      </Badge>
                    </Table.Td>
                  </Table.Tr>
                ))
              )}
            </Table.Tbody>
          </Table>
        </ScrollArea.Autosize>
      </Paper>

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
          disabled={validCount === 0}
        >
          {t('settings.import.commit', { count: validCount })}
        </Button>
      </Group>
    </Stack>
  );
};

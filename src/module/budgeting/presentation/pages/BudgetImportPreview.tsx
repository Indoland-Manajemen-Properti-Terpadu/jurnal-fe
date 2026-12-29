import { Badge, Group, Pagination, Paper, ScrollArea, Stack, Table, Text } from '@mantine/core';
import { useState } from 'react';
import { useTranslation } from '@/i18n';
import type { BudgetAccount } from '../../domain/budget';
import { sumAmounts } from '../../domain/budgetDraft';
import type { BudgetImportPreview as Preview } from '../../domain/budgetImport';
import { categoryKey } from './budgetEditorMath';

const PAGE_SIZE = 10;
const monthNames = new Set(
  ['id-ID', 'en-US'].flatMap((locale) =>
    Array.from({ length: 12 }, (_, index) =>
      (['long', 'short'] as const).map((month) =>
        new Intl.DateTimeFormat(locale, { month }).format(new Date(2026, index, 1)).toLowerCase()
      )
    ).flat()
  )
);

function amount(value: string | number | null | undefined): number | null {
  if (typeof value === 'number') return Number.isFinite(value) ? value : null;
  if (typeof value !== 'string' || !value.trim()) return null;
  const digits = value.replace(/[^\d.,-]/g, '');
  if (!/\d/.test(digits)) return null;
  const separator = Math.max(digits.lastIndexOf(','), digits.lastIndexOf('.'));
  const decimal = separator >= 0 && digits.length - separator - 1 <= 2 ? separator : -1;
  const normalized =
    decimal < 0
      ? digits.replace(/[.,]/g, '')
      : `${digits.slice(0, decimal).replace(/[.,]/g, '')}.${digits.slice(decimal + 1)}`;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : null;
}

export function BudgetImportPreview({
  preview,
  accounts,
}: {
  preview: Preview;
  accounts: BudgetAccount[];
}) {
  const { t, currentLanguage } = useTranslation('budgeting');
  const [page, setPage] = useState(1);
  const visible = preview.rows.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const ready =
    preview.canApply && preview.canImport && preview.invalidRows === 0 && !!preview.previewToken;
  const accountColumn = preview.columns.find((column) => /account|akun/i.test(column.key));
  const monthColumns = preview.columns.filter(
    (column) =>
      monthNames.has(column.title.toLowerCase()) ||
      monthNames.has(column.key.toLowerCase()) ||
      /^month_?(?:[1-9]|1[0-2])$/i.test(column.key)
  );
  const annualColumn = preview.columns.find((column) => /annual|setahun|total/i.test(column.key));
  const money = new Intl.NumberFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: preview.precision,
    maximumFractionDigits: preview.precision,
  });

  return (
    <Stack gap="md">
      <Text size="sm" fw={600} c={ready ? 'green.8' : 'red.7'}>
        {ready
          ? t('importReady', { count: preview.validRows })
          : preview.invalidRows
            ? t('importInvalid', { count: preview.invalidRows })
            : t('importBlocked')}
      </Text>
      <Paper withBorder radius="md" p={0} style={{ overflow: 'hidden' }}>
        <ScrollArea.Autosize mah={360} type="auto">
          <Table
            verticalSpacing="sm"
            horizontalSpacing="md"
            style={{ width: '100%', minWidth: 760, tableLayout: 'fixed' }}
          >
            <Table.Thead bg="var(--jurnal-color-table-header)">
              <Table.Tr>
                <Table.Th w="7%">{t('importRow')}</Table.Th>
                <Table.Th w="38%">{t('account')}</Table.Th>
                <Table.Th w="14%">{t('importFilling')}</Table.Th>
                <Table.Th w="20%" ta="right">
                  {t('importAnnualBudget')}
                </Table.Th>
                <Table.Th w="21%">{t('importCheckedResult')}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {visible.map((row) => {
                const accountText = String(row.values[accountColumn?.key ?? 'account'] ?? '—');
                const accountNumber = accountText.split(/\s*·\s*/)[0];
                const account = accounts.find((item) => item.accountNumber === accountNumber);
                const filled = monthColumns.filter((column) => {
                  const value = row.values[column.key];
                  return value !== null && value !== undefined && value !== '';
                });
                const monthlyAmounts = monthColumns.map((column) => amount(row.values[column.key]));
                const annualFromColumn = annualColumn ? amount(row.values[annualColumn.key]) : null;
                const annualValue =
                  annualFromColumn ??
                  (monthColumns.length > 0 && monthlyAmounts.every((value) => value !== null)
                    ? sumAmounts(monthlyAmounts as number[], preview.precision)
                    : null);
                return (
                  <Table.Tr key={row.rowNumber}>
                    <Table.Td>{row.rowNumber}</Table.Td>
                    <Table.Td>
                      <Text size="sm" fw={600}>
                        {accountText}
                      </Text>
                      {account && categoryKey[account.categoryID] && (
                        <Text size="xs" c="dimmed">
                          {t(categoryKey[account.categoryID])}
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      {monthColumns.length > 0
                        ? t('importMonthsFilled', { count: filled.length })
                        : '—'}
                    </Table.Td>
                    <Table.Td ta="right" fw={600}>
                      {annualValue === null ? '—' : money.format(annualValue)}
                    </Table.Td>
                    <Table.Td>
                      {row.errors.length ? (
                        <Stack gap={4}>
                          <Badge color="red" variant="light" w="fit-content">
                            {t('importNeedsFix')}
                          </Badge>
                          {row.errors.map((error, index) => (
                            <Text key={`${error.field}-${index}`} size="xs" c="red.7">
                              {error.message}
                            </Text>
                          ))}
                        </Stack>
                      ) : (
                        <Badge color="green" variant="light">
                          {t('importReadyStatus')}
                        </Badge>
                      )}
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        </ScrollArea.Autosize>
      </Paper>
      {preview.rows.length > PAGE_SIZE && (
        <Group justify="flex-end">
          <Pagination
            value={page}
            onChange={setPage}
            total={Math.ceil(preview.rows.length / PAGE_SIZE)}
          />
        </Group>
      )}
    </Stack>
  );
}

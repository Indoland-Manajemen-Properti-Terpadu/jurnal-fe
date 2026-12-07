import { useMemo, useState } from 'react';
import { Button, Group, Paper, SegmentedControl, Stack, Table, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { BudgetRow } from '../../domain/budget';
import {
  budgetCondition,
  combineBudgetMetrics,
  isRevenueCategory,
  sumBudgetRows,
  type BudgetMetrics,
} from './budgetReportMath';

type Props = {
  year: number;
  rows: BudgetRow[];
  months: { value: string; label: string }[];
  money: (value: number) => string;
  onSelectMonth: (month: string) => void;
};

type Metric = 'net' | 'revenue' | 'expense';

export function BudgetMonthlyComparison({ year, rows, months, money, onSelectMonth }: Props) {
  const { t } = useTranslation('budgeting');
  const [metric, setMetric] = useState<Metric>('expense');
  const data = useMemo(
    () =>
      months.map((month) => {
        const monthRows = rows.filter((row) => row.month === Number(month.value));
        const revenue = sumBudgetRows(monthRows.filter((row) => isRevenueCategory(row.categoryID)));
        const expense = sumBudgetRows(
          monthRows.filter((row) => !isRevenueCategory(row.categoryID))
        );
        return {
          month,
          revenue,
          expense,
          net: combineBudgetMetrics(revenue, expense),
          future:
            year > new Date().getFullYear() ||
            (year === new Date().getFullYear() && Number(month.value) > new Date().getMonth() + 1),
        };
      }),
    [months, rows, year]
  );
  const conditionText = (metrics: BudgetMetrics, future: boolean) => {
    if (future) return t('notStarted');
    if (metric === 'net') {
      return metrics.variance < 0 ? t('netBelowBudget') : t('targetReached');
    }
    const isRevenue = metric === 'revenue';
    const condition = budgetCondition(metrics, isRevenue);
    if (condition === 'OUTSIDE_BUDGET') {
      return metric === 'expense' ? t('expenseUnbudgeted') : t('unplanned');
    }
    if (condition === 'BELOW_TARGET') return t('belowTarget');
    if (condition === 'OVER_BUDGET') return t('overBudget');
    if (condition === 'NEAR_LIMIT') return t('nearLimit');
    return metric === 'revenue' ? t('targetReached') : t('withinBudget');
  };
  const selectedMetrics = (entry: (typeof data)[number]) => {
    if (metric === 'revenue') return entry.revenue;
    if (metric === 'expense') return entry.expense;
    return entry.net;
  };

  return (
    <Paper withBorder radius="lg" p={0}>
      <Stack gap={0}>
        <Group justify="space-between" p="md" wrap="wrap">
          <div>
            <Text fw={700}>{t('monthlyComparison')}</Text>
            <Text size="sm" c="dimmed">
              {t('monthlyComparisonHelp', { year })}
            </Text>
          </div>
          <SegmentedControl
            value={metric}
            onChange={(value) => setMetric(value as Metric)}
            data={[
              { value: 'net', label: t('netProfit') },
              { value: 'revenue', label: t('revenue') },
              { value: 'expense', label: t('expense') },
            ]}
          />
        </Group>
        <Table.ScrollContainer minWidth={950}>
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t('month').toLocaleUpperCase()}</Table.Th>
                <Table.Th ta="right">{t('amount').toLocaleUpperCase()}</Table.Th>
                <Table.Th ta="right">{t('actual').toLocaleUpperCase()}</Table.Th>
                <Table.Th ta="right">{t('varianceShort').toLocaleUpperCase()}</Table.Th>
                <Table.Th>{t('budgetCondition').toLocaleUpperCase()}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {data.map((entry) => {
                const metrics = selectedMetrics(entry);
                return (
                  <Table.Tr key={entry.month.value}>
                    <Table.Td>
                      <Button
                        variant="subtle"
                        size="compact-md"
                        onClick={() => onSelectMonth(entry.month.value)}
                        aria-label={t('showMonthAccounts', { month: entry.month.label, year })}
                      >
                        {entry.month.label}
                      </Button>
                    </Table.Td>
                    <Table.Td ta="right">{money(metrics.planned)}</Table.Td>
                    <Table.Td ta="right">{entry.future ? '—' : money(metrics.actual)}</Table.Td>
                    <Table.Td ta="right" c={metrics.variance < 0 ? 'red.7' : 'green.7'}>
                      {entry.future ? '—' : money(metrics.variance)}
                    </Table.Td>
                    <Table.Td>
                      <Text
                        size="sm"
                        c={entry.future ? 'dimmed' : metrics.variance < 0 ? 'red.7' : 'green.7'}
                      >
                        {conditionText(metrics, entry.future)}
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                );
              })}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
        <Text size="sm" c="dimmed" p="md">
          {t('varianceHelp')}
        </Text>
      </Stack>
    </Paper>
  );
}

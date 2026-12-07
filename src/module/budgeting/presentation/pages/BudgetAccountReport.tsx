import { useState } from 'react';
import { Box, Divider, Paper, Stack, Tabs, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { Budget, BudgetRow } from '../../domain/budget';
import { BudgetEvidenceDrawer } from './BudgetEvidenceDrawer';
import { BudgetAccountDetailDrawer } from './BudgetAccountDetailDrawer';
import { BudgetAccountBreakdown } from './BudgetAccountBreakdown';
import { BudgetMonthlyComparison } from './BudgetMonthlyComparison';
import { BudgetPeriodToolbar, type BudgetPeriodMode } from './BudgetPeriodToolbar';
import { BudgetSummaryCards } from './BudgetSummaryCards';
import {
  combineBudgetMetrics,
  groupAccountsForPeriod,
  isRevenueCategory,
  sumBudgetRows,
  type BudgetAccountPeriod,
} from './budgetReportMath';

type Props = {
  budget: Budget;
  months: { value: string; label: string }[];
  monthLabel: (value: number) => string;
  money: (value: number) => string;
};

export function BudgetAccountReport({ budget, months, monthLabel, money }: Props) {
  const { t } = useTranslation('budgeting');
  const currentMonth = new Date().getMonth() + 1;
  const [month, setMonth] = useState(String(currentMonth));
  const [periodMode, setPeriodMode] = useState<BudgetPeriodMode>('range');
  const [fromMonth, setFromMonth] = useState('1');
  const [toMonth, setToMonth] = useState(String(currentMonth));
  const [tab, setTab] = useState<string | null>('account');
  const [evidenceRow, setEvidenceRow] = useState<BudgetRow | null>(null);
  const [selectedAccount, setSelectedAccount] = useState<BudgetAccountPeriod | null>(null);
  const inPeriod = (value: number) =>
    periodMode === 'year' ||
    (periodMode === 'month'
      ? value === Number(month)
      : value >= Number(fromMonth) && value <= Number(toMonth));
  const selectedRows = budget.rows.filter((row) => inPeriod(row.month));
  const revenue = sumBudgetRows(selectedRows.filter((row) => isRevenueCategory(row.categoryID)));
  const expense = sumBudgetRows(selectedRows.filter((row) => !isRevenueCategory(row.categoryID)));
  const net = combineBudgetMetrics(revenue, expense);
  const accounts = groupAccountsForPeriod(budget.rows, inPeriod, periodMode === 'month');
  const selectedPeriod =
    periodMode === 'month'
      ? `${monthLabel(Number(month))} ${budget.year}`
      : `${monthLabel(periodMode === 'year' ? 1 : Number(fromMonth))} – ${monthLabel(
          periodMode === 'year' ? 12 : Number(toMonth)
        )} ${budget.year}`;
  const selectedMonths = Array.from({ length: 12 }, (_, index) => index + 1).filter((value) =>
    inPeriod(value)
  );

  const showMonth = (value: string) => {
    setMonth(value);
    setPeriodMode('month');
    setTab('account');
  };

  return (
    <>
      <BudgetPeriodToolbar
        months={months}
        periodMode={periodMode}
        setPeriodMode={setPeriodMode}
        month={month}
        setMonth={setMonth}
        fromMonth={fromMonth}
        setFromMonth={setFromMonth}
        toMonth={toMonth}
        setToMonth={setToMonth}
        selectedPeriod={selectedPeriod}
      />
      <BudgetSummaryCards
        revenue={revenue}
        expense={expense}
        net={net}
        selectedPeriod={selectedPeriod}
        money={money}
      />
      <Paper withBorder radius="lg" p={0}>
        <Stack gap={0}>
          <Box p="md">
            <Text fw={700}>{t('report')}</Text>
            <Text size="sm" c="dimmed">
              {t('budgetComparisonHelp')}
            </Text>
          </Box>
          <Divider />
          <Tabs value={tab} onChange={setTab} color="primary" variant="default">
            <Tabs.List px="md">
              <Tabs.Tab value="month">{t('perMonth')}</Tabs.Tab>
              <Tabs.Tab value="account">{t('perAccount')}</Tabs.Tab>
            </Tabs.List>
            <Tabs.Panel value="month" p="md">
              <BudgetMonthlyComparison
                year={budget.year}
                rows={budget.rows}
                months={months}
                money={money}
                onSelectMonth={showMonth}
              />
            </Tabs.Panel>
            <Tabs.Panel value="account" p="md">
              <BudgetAccountBreakdown
                year={budget.year}
                accounts={accounts}
                money={money}
                selectedPeriod={selectedPeriod}
                onAccount={setSelectedAccount}
                onEvidence={setEvidenceRow}
              />
            </Tabs.Panel>
          </Tabs>
          <Text size="xs" c="dimmed" px="md" pb="md">
            {t('source')}
          </Text>
        </Stack>
      </Paper>
      <BudgetEvidenceDrawer
        year={budget.year}
        row={evidenceRow}
        onClose={() => setEvidenceRow(null)}
      />
      <BudgetAccountDetailDrawer
        budget={budget}
        account={selectedAccount}
        selectedMonths={selectedMonths}
        selectedPeriod={selectedPeriod}
        monthLabel={monthLabel}
        money={money}
        onClose={() => setSelectedAccount(null)}
      />
    </>
  );
}

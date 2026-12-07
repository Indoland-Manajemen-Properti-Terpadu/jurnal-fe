import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Group,
  Menu,
  Paper,
  SegmentedControl,
  Select,
  Skeleton,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import { IconArrowLeft, IconDownload, IconReportMoney } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { AppShellLayout } from '@/components/AppShellLayout';
import { ModuleHeader } from '@/components/ModuleHeader/ModuleHeader';
import { useTranslation } from '@/i18n';
import { useMyGrants } from '@/module/user-management';
import { routes } from '@/router/routes';
import type { BudgetRow } from '../../domain/budget';
import { sumMoney } from '../../domain/budgetDraft';
import { useBudget, useBudgets } from '../hooks/useBudgets';
import { useBudgetExport } from '../hooks/useBudgetExport';
import { BudgetEvidenceDrawer } from './BudgetEvidenceDrawer';

const CATEGORY_ORDER = ['PDP', 'HPP', 'BOP', 'PLN', 'BLN'];

export function BudgetIncomeStatementPage() {
  const { t, currentLanguage } = useTranslation('budgeting');
  const navigate = useNavigate();
  const { can, isReady } = useMyGrants();
  const allowed = can('JP-BUDGET', 'read');
  const [year, setYear] = useState(new Date().getFullYear());
  const [mode, setMode] = useState<'month' | 'ytd' | 'year'>('ytd');
  const [month, setMonth] = useState(new Date().getMonth() + 1);
  const [evidence, setEvidence] = useState<BudgetRow | null>(null);
  const list = useBudgets(isReady && allowed);
  const exists = list.data?.some((item) => item.year === year) ?? false;
  const detail = useBudget(year, isReady && allowed && exists);
  const exportBudget = useBudgetExport();
  const precision = detail.data?.precision ?? 2;
  const money = (value: number) =>
    new Intl.NumberFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: precision,
      maximumFractionDigits: precision,
    }).format(value);
  const months = Array.from({ length: 12 }, (_, index) => ({
    value: String(index + 1),
    label: new Intl.DateTimeFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
      month: 'long',
    }).format(new Date(2026, index, 1)),
  }));
  const yearOptions = [
    ...new Set([year, year - 1, year + 1, ...(list.data ?? []).map((item) => item.year)]),
  ]
    .sort((a, b) => b - a)
    .map((value) => ({ value: String(value), label: String(value) }));
  const effective =
    detail.data && (detail.data.status === 'APPROVED' || detail.data.approvedVersion);
  const filtered = (effective ? (detail.data?.rows ?? []) : []).filter(
    (row) => mode === 'year' || (mode === 'month' ? row.month === month : row.month <= month)
  );
  const accountGroups = new Map<string, BudgetRow[]>();
  filtered.forEach((row) =>
    accountGroups.set(row.account, [...(accountGroups.get(row.account) ?? []), row])
  );
  const accounts = [...accountGroups.values()].map((rows) => ({
    ...rows[0],
    planned: sumMoney(rows.map((row) => row.planned)),
    actual: sumMoney(rows.map((row) => row.actual)),
    variance: sumMoney(rows.map((row) => row.variance)),
  }));
  const total = (rows: typeof accounts) => ({
    planned: sumMoney(rows.map((row) => row.planned)),
    actual: sumMoney(rows.map((row) => row.actual)),
    variance: sumMoney(rows.map((row) => row.variance)),
  });
  const revenue = accounts.filter((row) => ['PDP', 'PLN'].includes(row.categoryID));
  const expense = accounts.filter((row) => !['PDP', 'PLN'].includes(row.categoryID));
  const revenueTotal = total(revenue);
  const expenseTotal = total(expense);
  const net = {
    planned: sumMoney([revenueTotal.planned, -expenseTotal.planned]),
    actual: sumMoney([revenueTotal.actual, -expenseTotal.actual]),
    variance: sumMoney([revenueTotal.variance, expenseTotal.variance]),
  };

  return (
    <AppShellLayout>
      <Box p={{ base: 'md', sm: 'xl' }}>
        <Stack gap="lg">
          <ModuleHeader
            icon={IconReportMoney}
            title={t('budgetIncomeTitle')}
            description={t('budgetIncomeDescription')}
            actions={
              <Button
                variant="default"
                leftSection={<IconArrowLeft size={16} />}
                onClick={() => navigate(routes.reports.main)}
              >
                {t('backToReports')}
              </Button>
            }
          />
          <Paper withBorder radius="lg" p="md">
            <Group align="flex-end" wrap="wrap">
              <Select
                label={t('year')}
                data={yearOptions}
                value={String(year)}
                onChange={(value) => value && setYear(Number(value))}
                w={130}
              />
              <SegmentedControl
                color="primary"
                value={mode}
                onChange={(value) => setMode(value as typeof mode)}
                data={[
                  { value: 'month', label: t('monthly') },
                  { value: 'ytd', label: t('throughMonth') },
                  { value: 'year', label: t('wholeYear') },
                ]}
              />
              {mode !== 'year' && (
                <Select
                  label={t('month')}
                  data={months}
                  value={String(month)}
                  onChange={(value) => value && setMonth(Number(value))}
                  w={170}
                />
              )}
              {effective && (
                <Menu shadow="md">
                  <Menu.Target>
                    <Button variant="default" leftSection={<IconDownload size={16} />}>
                      {t('export')}
                    </Button>
                  </Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Item onClick={() => exportBudget(year, 'pdf', mode, month)}>
                      PDF
                    </Menu.Item>
                    <Menu.Item onClick={() => exportBudget(year, 'xlsx', mode, month)}>
                      Excel
                    </Menu.Item>
                    <Menu.Item onClick={() => exportBudget(year, 'csv', mode, month)}>
                      CSV
                    </Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              )}
            </Group>
          </Paper>
          {!isReady || list.isLoading || (exists && detail.isLoading) ? (
            <Skeleton height={240} radius="lg" />
          ) : null}
          {isReady && !allowed && <Alert color="orange">{t('noAccess')}</Alert>}
          {(list.isError || detail.isError) && <Alert color="red">{t('loadFailed')}</Alert>}
          {isReady && allowed && !list.isLoading && !effective && !detail.isLoading && (
            <Paper withBorder radius="lg" p="xl">
              <Text ta="center">{t('noApprovedBudget', { year })}</Text>
            </Paper>
          )}
          {effective && (
            <Paper withBorder radius="lg" p="md">
              <Stack>
                <Text fw={700}>{detail.data?.approvedVersion?.name ?? detail.data?.name}</Text>
                <Table.ScrollContainer minWidth={800}>
                  <Table striped highlightOnHover>
                    <Table.Thead>
                      <Table.Tr>
                        <Table.Th>{t('account')}</Table.Th>
                        <Table.Th ta="right">{t('amount')}</Table.Th>
                        <Table.Th ta="right">{t('actual')}</Table.Th>
                        <Table.Th ta="right">{t('variance')}</Table.Th>
                      </Table.Tr>
                    </Table.Thead>
                    <Table.Tbody>
                      {CATEGORY_ORDER.map((category) => {
                        const rows = accounts.filter((row) => row.categoryID === category);
                        if (!rows.length) return null;
                        return rows.map((row) => (
                          <Table.Tr key={row.account}>
                            <Table.Td>
                              {row.accountNumber} · {row.accountName}
                            </Table.Td>
                            <Table.Td ta="right">{money(row.planned)}</Table.Td>
                            <Table.Td ta="right">
                              {mode === 'month' ? (
                                <Button
                                  size="compact-sm"
                                  variant="subtle"
                                  onClick={() =>
                                    setEvidence(
                                      filtered.find((item) => item.account === row.account) ?? null
                                    )
                                  }
                                >
                                  {money(row.actual)}
                                </Button>
                              ) : (
                                money(row.actual)
                              )}
                            </Table.Td>
                            <Table.Td ta="right">{money(row.variance)}</Table.Td>
                          </Table.Tr>
                        ));
                      })}
                      <Table.Tr>
                        <Table.Th>{t('revenue')}</Table.Th>
                        <Table.Th ta="right">{money(revenueTotal.planned)}</Table.Th>
                        <Table.Th ta="right">{money(revenueTotal.actual)}</Table.Th>
                        <Table.Th ta="right">{money(revenueTotal.variance)}</Table.Th>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Th>{t('expense')}</Table.Th>
                        <Table.Th ta="right">{money(expenseTotal.planned)}</Table.Th>
                        <Table.Th ta="right">{money(expenseTotal.actual)}</Table.Th>
                        <Table.Th ta="right">{money(expenseTotal.variance)}</Table.Th>
                      </Table.Tr>
                      <Table.Tr>
                        <Table.Th>{t('netProfit')}</Table.Th>
                        <Table.Th ta="right">{money(net.planned)}</Table.Th>
                        <Table.Th ta="right">{money(net.actual)}</Table.Th>
                        <Table.Th ta="right">{money(net.variance)}</Table.Th>
                      </Table.Tr>
                    </Table.Tbody>
                  </Table>
                </Table.ScrollContainer>
              </Stack>
            </Paper>
          )}
          <BudgetEvidenceDrawer year={year} row={evidence} onClose={() => setEvidence(null)} />
        </Stack>
      </Box>
    </AppShellLayout>
  );
}

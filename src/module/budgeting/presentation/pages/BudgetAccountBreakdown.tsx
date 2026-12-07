import { Fragment, useState } from 'react';
import { Badge, Button, Group, Paper, SegmentedControl, Stack, Table, Text } from '@mantine/core';
import { IconChevronRight } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { BudgetRow } from '../../domain/budget';
import { sumBudgetRows, subtractBudgetMetrics, type BudgetAccountPeriod } from './budgetReportMath';

type Props = {
  year: number;
  accounts: BudgetAccountPeriod[];
  money: (value: number) => string;
  selectedPeriod: string;
  onAccount: (row: BudgetAccountPeriod) => void;
  onEvidence: (row: BudgetRow) => void;
};

const CATEGORY_ORDER = ['PDP', 'HPP', 'BOP', 'PLN', 'BLN'] as const;

export function BudgetAccountBreakdown({
  year,
  accounts,
  money,
  selectedPeriod,
  onAccount,
  onEvidence,
}: Props) {
  const { t } = useTranslation('budgeting');
  const [scope, setScope] = useState('all');
  const categoryLabels: Record<(typeof CATEGORY_ORDER)[number], string> = {
    PDP: t('revenueBusiness'),
    HPP: t('costOfSales'),
    BOP: t('operatingExpense'),
    PLN: t('otherRevenue'),
    BLN: t('otherExpense'),
  };
  const visibleAccounts = accounts.filter(
    (account) => scope === 'all' || account.condition !== 'ON_TRACK'
  );
  const groups = CATEGORY_ORDER.map((category) => ({
    category,
    label: categoryLabels[category],
    rows: visibleAccounts.filter((row) => row.categoryID === category),
    allRows: accounts.filter((row) => row.categoryID === category),
  }));
  const totals = new Map(
    CATEGORY_ORDER.map((category) => [
      category,
      sumBudgetRows(accounts.filter((row) => row.categoryID === category)),
    ])
  );
  const gross = subtractBudgetMetrics(totals.get('PDP')!, totals.get('HPP')!);
  const operating = subtractBudgetMetrics(gross, totals.get('BOP')!);
  const beforeTax = subtractBudgetMetrics(
    { planned: operating.planned, actual: operating.actual, variance: operating.variance },
    {
      planned: totals.get('BLN')!.planned - totals.get('PLN')!.planned,
      actual: totals.get('BLN')!.actual - totals.get('PLN')!.actual,
      variance: totals.get('BLN')!.variance + totals.get('PLN')!.variance,
    }
  );
  const net = beforeTax;
  const formatBudget = (planned: number, actual: number) =>
    planned === 0 && actual !== 0 ? t('notBudgeted') : money(planned);
  const conditionLabel = (row: BudgetRow) => {
    if (row.condition === 'OUTSIDE_BUDGET') return t('unplanned');
    if (row.condition === 'BELOW_TARGET') return t('belowTarget');
    if (row.condition === 'OVER_BUDGET') return t('overBudget');
    if (row.condition === 'NEAR_LIMIT') return t('nearLimit');
    return ['PDP', 'PLN'].includes(row.categoryID) ? t('targetReached') : t('withinBudget');
  };
  const monthHasNotStarted = (month: number) => {
    const now = new Date();
    return year > now.getFullYear() || (year === now.getFullYear() && month > now.getMonth() + 1);
  };
  const tableRow = (row: BudgetAccountPeriod) => (
    <Table.Tr key={row.account}>
      <Table.Td>
        <Button
          variant="subtle"
          size="compact-md"
          leftSection={<IconChevronRight size={16} />}
          onClick={() => onAccount(row)}
          aria-haspopup="dialog"
          aria-label={`${t('openAccountDetails')} ${row.accountNumber} ${row.accountName}`}
          style={{ height: 'auto', textAlign: 'left', whiteSpace: 'normal' }}
        >
          <Stack gap={0} align="flex-start">
            <Text fw={600}>{row.accountName}</Text>
            <Text size="xs" c="dimmed">
              {row.accountNumber}
            </Text>
          </Stack>
        </Button>
      </Table.Td>
      <Table.Td ta="right" style={{ whiteSpace: 'nowrap' }}>
        {formatBudget(row.planned, row.actual)}
      </Table.Td>
      <Table.Td ta="right" style={{ whiteSpace: 'nowrap' }}>
        {row.month && monthHasNotStarted(row.month) ? (
          '—'
        ) : row.month ? (
          <Button variant="subtle" size="compact-sm" onClick={() => onEvidence(row)}>
            {money(row.actual)}
          </Button>
        ) : (
          money(row.actual)
        )}
      </Table.Td>
      <Table.Td
        ta="right"
        c={row.variance < 0 ? 'red.7' : 'green.7'}
        style={{ whiteSpace: 'nowrap' }}
      >
        {row.month && monthHasNotStarted(row.month) ? '—' : money(row.variance)}
      </Table.Td>
      <Table.Td>
        {row.month && monthHasNotStarted(row.month) ? (
          <Text size="sm" c="dimmed">
            {t('notStarted')}
          </Text>
        ) : (
          <Badge
            color={
              row.condition === 'ON_TRACK'
                ? 'green'
                : row.condition === 'OUTSIDE_BUDGET'
                  ? 'red'
                  : 'orange'
            }
            variant="light"
          >
            {conditionLabel(row)}
          </Badge>
        )}
      </Table.Td>
    </Table.Tr>
  );

  return (
    <Paper withBorder radius="lg" p={0}>
      <Stack gap={0}>
        <Group justify="space-between" p="md" wrap="wrap">
          <div>
            <Text fw={700}>{t('accountDetails')}</Text>
            <Text size="sm" c="dimmed">
              {selectedPeriod} · {t('accountDetailsHelp')}
            </Text>
          </div>
          <Stack gap={4}>
            <Text size="xs" fw={600}>
              {t('showAccounts')}
            </Text>
            <SegmentedControl
              value={scope}
              onChange={setScope}
              data={[
                { value: 'all', label: t('allAccounts') },
                { value: 'attention', label: t('needsAttention') },
              ]}
            />
          </Stack>
        </Group>
        <Table.ScrollContainer minWidth={1040}>
          <Table striped highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t('account').toLocaleUpperCase()}</Table.Th>
                <Table.Th ta="right">{t('amount').toLocaleUpperCase()}</Table.Th>
                <Table.Th ta="right">{t('actual').toLocaleUpperCase()}</Table.Th>
                <Table.Th ta="right">{t('varianceShort').toLocaleUpperCase()}</Table.Th>
                <Table.Th>{t('budgetCondition').toLocaleUpperCase()}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {scope === 'all' && accounts.length === 0 && (
                <Table.Tr>
                  <Table.Td colSpan={5}>{t('noRows')}</Table.Td>
                </Table.Tr>
              )}
              {scope === 'attention' && visibleAccounts.length === 0 && (
                <Table.Tr>
                  <Table.Td colSpan={5}>{t('noAttentionAccounts')}</Table.Td>
                </Table.Tr>
              )}
              {accounts.length > 0 &&
                groups.map((group) => {
                  const metrics = totals.get(group.category)!;
                  return (
                    <Fragment key={group.category}>
                      {group.allRows.length > 0 && group.rows.length > 0 && (
                        <Table.Tr bg="gray.0">
                          <Table.Td colSpan={5}>
                            <Group gap="xs">
                              <Text fw={700}>{group.label}</Text>
                              <Text size="xs" c="dimmed">
                                {t('accountCountShort', { count: group.rows.length })}
                              </Text>
                            </Group>
                          </Table.Td>
                        </Table.Tr>
                      )}
                      {group.rows.map(tableRow)}
                      {scope === 'all' && group.allRows.length > 0 && (
                        <MetricsRow
                          label={t('totalOf', { name: group.label })}
                          metrics={metrics}
                          money={money}
                        />
                      )}
                      {group.category === 'HPP' && scope === 'all' && (
                        <MetricsRow label={t('grossProfit')} metrics={gross} money={money} strong />
                      )}
                      {group.category === 'BOP' && scope === 'all' && (
                        <MetricsRow
                          label={t('operatingProfit')}
                          metrics={operating}
                          money={money}
                          strong
                        />
                      )}
                      {group.category === 'BLN' && scope === 'all' && (
                        <>
                          <MetricsRow
                            label={t('profitBeforeTax')}
                            metrics={beforeTax}
                            money={money}
                            strong
                          />
                          <MetricsRow label={t('netProfit')} metrics={net} money={money} strong />
                        </>
                      )}
                    </Fragment>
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

type MetricsRowProps = {
  label: string;
  metrics: ReturnType<typeof sumBudgetRows>;
  money: (value: number) => string;
  strong?: boolean;
};

function MetricsRow({ label, metrics, money, strong = false }: MetricsRowProps) {
  return (
    <Table.Tr>
      <Table.Th fw={strong ? 800 : 600}>{label}</Table.Th>
      <Table.Th ta="right">{metrics.planned ? money(metrics.planned) : '—'}</Table.Th>
      <Table.Th ta="right">{money(metrics.actual)}</Table.Th>
      <Table.Th ta="right" c={metrics.variance < 0 ? 'red.7' : 'green.7'}>
        {money(metrics.variance)}
      </Table.Th>
      <Table.Td />
    </Table.Tr>
  );
}

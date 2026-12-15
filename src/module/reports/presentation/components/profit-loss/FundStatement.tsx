import { Group, Paper, ScrollArea, Select, SimpleGrid, Stack, Table, Text } from '@mantine/core';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import {
  fundKeys,
  type FundKey,
  type FundStatement,
  type ProfitLossStatementPair,
} from '@/module/reports/domain/profitLoss.types';
import { formatAmount } from '@/module/reports/domain/reportFormat';
import {
  useReportNegativeFormat,
  useReportPrecision,
} from '@/module/reports/presentation/hooks/useReportPrecision';
import { StatementHeading } from './StatementHeading';
import classes from './ProfitLossStatementTable.module.css';

function useAmount() {
  const precision = useReportPrecision();
  const negative = useReportNegativeFormat();
  return (value: number) => (value === 0 ? '–' : formatAmount(value, precision, negative));
}

interface FundProps {
  funds: FundStatement;
  fund: FundKey;
}

export function FundSummary({
  funds,
  compare,
  fund,
  onChange,
}: FundProps & {
  compare: string | undefined;
  onChange: (key: FundKey) => void;
}) {
  const { t } = useTranslation('reports');
  const amount = useAmount();
  return (
    <Stack gap="md">
      {compare && funds.split && (
        <Select
          label={t('profitLoss.fundGroup')}
          w={240}
          value={fund}
          allowDeselect={false}
          data={(['total', 'unrestricted', 'restricted'] as const).map((value) => ({
            value,
            label: funds.labels[value],
          }))}
          onChange={(value) =>
            onChange(value === 'restricted' || value === 'unrestricted' ? value : 'total')
          }
        />
      )}
      <SimpleGrid cols={{ base: 1, sm: 3 }}>
        {funds.rows
          .filter((row) => row.type === 'total' || row.type === 'grand')
          .map((row) => (
            <Paper key={row.label} withBorder radius="lg" p="md">
              <Text size="sm" fw={600}>
                {row.type === 'grand'
                  ? t(row.values[fund] < 0 ? 'profitLoss.deficit' : 'profitLoss.surplus')
                  : row.label}
              </Text>
              <Text fz="xl" fw={700} mb="xs" c={row.values[fund] < 0 ? 'red.7' : 'primary.7'}>
                {amount(row.values[fund])}
              </Text>
              {compare && (
                <Text size="xs" c="dimmed" mb="xs">
                  {t('profitLoss.comparedValue', {
                    period: compare,
                    value: amount(row.changes[fund].base),
                  })}
                </Text>
              )}
              {funds.split &&
                fund === 'total' &&
                fundKeys
                  .filter((key) => key !== 'total')
                  .map((key) => (
                    <Group key={key} justify="space-between">
                      <Text size="xs" c="dimmed">
                        {funds.labels[key]}
                      </Text>
                      <Text size="xs">{amount(row.values[key])}</Text>
                    </Group>
                  ))}
            </Paper>
          ))}
      </SimpleGrid>
    </Stack>
  );
}

const categoryKeys: Record<string, string> = {
  revenue: 'tableRevenueSection',
  directCost: 'tableDirectCostSection',
  opex: 'tableOperatingExpenseSection',
  otherIncome: 'tableOtherIncomeSection',
  otherExpense: 'tableOtherExpenseSection',
  tax: 'tableIncomeTaxSection',
};

export function FundTable({
  funds,
  fund,
  statement,
  company,
  mode,
  hideZero,
  search,
}: FundProps & {
  statement: ProfitLossStatementPair;
  company?: string;
  mode: 'rinci' | 'ringkas';
  hideZero: boolean;
  search: string;
}) {
  const { t, currentLanguage } = useTranslation('reports');
  const amount = useAmount();
  const { current, compare } = statement;
  const keys: readonly FundKey[] = compare ? [fund] : funds.split ? fundKeys : ['total'];
  const headers = compare
    ? [current.label, compare.label, funds.change, '%']
    : keys.map((key) => funds.labels[key]);
  const query = search.trim().toLowerCase();
  const rows = funds.rows.filter((row) => {
    if (row.type !== 'account') return true;
    if (mode === 'ringkas' || !`${row.code} ${row.label}`.toLowerCase().includes(query)) {
      return false;
    }
    return (
      !hideZero ||
      keys.some((key) => row.values[key] !== 0) ||
      (compare && row.changes[fund].base !== 0)
    );
  });
  const percent = new Intl.NumberFormat(currentLanguage, {
    style: 'percent',
    maximumFractionDigits: 1,
  });
  return (
    <>
      <StatementHeading
        company={company}
        title={t('profitLoss.nonprofitTitle')}
        current={current}
        compare={compare}
        group={compare && funds.split ? funds.labels[fund] : undefined}
      />
      <ScrollArea>
        <Table
          className={classes.table}
          striped={false}
          data-funds={compare ? 'compare' : 'single'}
          verticalSpacing="sm"
          horizontalSpacing="md"
        >
          <colgroup>
            <col className={classes.codeColumn} />
            <col className={classes.accountColumn} />
            {headers.map((_, index) => (
              <col key={index} />
            ))}
          </colgroup>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{t('profitLoss.colCode')}</Table.Th>
              <Table.Th>{t('profitLoss.colAccount')}</Table.Th>
              {headers.map((header, index) => (
                <Table.Th key={index} ta="right">
                  {header}
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {mode === 'rinci' && !rows.some((row) => row.type === 'account') && (
              <Table.Tr>
                <Table.Td colSpan={headers.length + 2}>
                  {t(query ? 'profitLoss.noMatchTitle' : 'profitLoss.emptyTitle')}
                </Table.Td>
              </Table.Tr>
            )}
            {rows.map((row) => {
              if (row.type === 'section') {
                return (
                  <Table.Tr key={row.label} data-kind="section">
                    <Table.Td colSpan={headers.length + 2}>{row.label}</Table.Td>
                  </Table.Tr>
                );
              }
              const diff = row.changes[fund];
              const values = compare
                ? [row.values[fund], diff.base, diff.change]
                : keys.map((key) => row.values[key]);
              return (
                <Table.Tr key={row.id || row.label} data-kind={row.type}>
                  {row.type === 'account' ? (
                    <>
                      <Table.Td className={classes.code}>{row.code}</Table.Td>
                      <Table.Td>
                        <Text
                          component={Link}
                          c="primary.7"
                          fw={500}
                          size="sm"
                          className={classes.accountLink}
                          to={`${routes.accountLedger.nonCashBank.replace(':idAccount', row.id)}?from=${current.from}&to=${current.to}`}
                        >
                          {row.label}
                        </Text>
                        <Text size="xs" c="dimmed">
                          {t(`profitLoss.${categoryKeys[row.category]}`)}
                        </Text>
                      </Table.Td>
                    </>
                  ) : (
                    <Table.Td colSpan={2}>{row.label}</Table.Td>
                  )}
                  {values.map((value, index) => (
                    <Table.Td
                      key={index}
                      ta="right"
                      className={value < 0 ? classes.negative : undefined}
                    >
                      {amount(value)}
                    </Table.Td>
                  ))}
                  {compare && (
                    <Table.Td ta="right">
                      {diff.percent === null ? '–' : percent.format(diff.percent)}
                    </Table.Td>
                  )}
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </ScrollArea>
      <Text size="xs" c="dimmed" className={classes.note}>
        {t('profitLoss.journalFootnote', {
          count: String(current.journalCount),
          from: current.from,
          to: current.to,
          sources:
            Object.entries(current.modules)
              .map(([name, count]) => `${name} ${count}`)
              .join(' · ') || t('profitLoss.noJournalSources'),
        })}
      </Text>
    </>
  );
}

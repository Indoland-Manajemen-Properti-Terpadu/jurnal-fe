import {
  Alert,
  Group,
  Paper,
  ScrollArea,
  SegmentedControl,
  Stack,
  Table,
  Text,
} from '@mantine/core';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import type {
  EquityPeriod,
  EquityStatement,
  EquityView,
} from '@/module/reports/domain/equityStatement';
import { formatAmount } from '@/module/reports/domain/reportFormat';
import { EquitySources } from './EquitySources';
import { displayLongDate } from '../profit-loss/StatementHeading';
import styles from '../profit-loss/ProfitLossStatementTable.module.css';
import cards from '../profit-loss/ProfitLossSummaryPanel.module.css';
import classes from './EquityChangesTable.module.css';

interface Props {
  report: EquityStatement;
  company?: string;
  view: EquityView;
  onChange: (v: EquityView) => void;
}

export default function EquityChangesTable({ report, company, view, onChange }: Props) {
  const { t, currentLanguage } = useTranslation('reports');
  const label = (key: string) => t(`equityChanges.${key}`);
  const date = (value: string) => displayLongDate(value, currentLanguage);
  const range = (p: EquityPeriod) =>
    `${date(p.startDate)} ${t('profitLoss.periodUntil')} ${date(p.endDate)}`;
  const money = (value: number) =>
    value === 0 ? '–' : formatAmount(value, report.precision, report.negativeFormat);
  const compact = new Intl.NumberFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
    style: 'currency',
    currency: 'IDR',
    notation: 'compact',
    maximumFractionDigits: 1,
  });
  const short = (n: number) =>
    !n
      ? '–'
      : n < 0 && report.negativeFormat !== 'minus'
        ? `(${compact.format(-n)})`
        : compact.format(n);
  const { nonprofit, opening, closing, profit, checks, compare } = report;
  const balance = label(nonprofit ? 'position' : 'balance');
  const result = label(
    nonprofit ? (profit < 0 ? 'deficit' : 'surplus') : profit < 0 ? 'loss' : 'profit'
  );
  const source = label(nonprofit ? 'netSource' : 'source');
  const asOf = (value: string) => t('equityChanges.asOf', { date: date(value) });
  const match = t('equityChanges.match', { report: balance });
  const metrics = [
    {
      label: label(nonprofit ? 'netOpening' : 'opening'),
      amount: opening.total,
      hint: asOf(report.startDate),
    },
    { label: result, amount: profit, hint: source },
    nonprofit
      ? {
          label: label(report.hasReserve ? 'reserve' : 'restricted'),
          amount: report.reserve,
          hint: report.hasReserve ? label('restricted') : asOf(report.endDate),
        }
      : {
          label: label('owners'),
          amount: report.owner,
          hint: label(report.hasOwner ? 'ownerHelp' : 'none'),
        },
    {
      label: label(nonprofit ? 'netClosing' : 'closing'),
      amount: closing,
      hint: asOf(report.endDate) + (checks.closing === 0 ? ` · ${match}` : ''),
    },
  ];
  const tabs = [
    { value: 'summary', label: label(nonprofit ? 'net' : 'summary') },
    ...(!nonprofit ? [{ value: 'matrix', label: label('matrix') }] : []),
    { value: 'accounts', label: label('accounts') },
  ];
  const series = report.periods?.length ? report.periods : null;
  const columnSummary = Boolean(series && !nonprofit && view === 'summary');
  const periodCaption = (p: EquityPeriod) =>
    new Intl.DateTimeFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
      year: 'numeric',
      ...(report.breakdown === 'month' ? { month: 'short' as const } : {}),
    }).format(new Date(`${p.startDate}T12:00:00`));
  const blocks = series
    ? columnSummary
      ? [
          {
            ...report,
            tables: {
              ...report.tables,
              summary: {
                headers: [report.tables.summary!.headers[0], ...series.map(periodCaption)],
                rows: report.tables.summary!.rows.map((r) => ({
                  ...r,
                  values: series.map(
                    (p) =>
                      p.tables.summary!.rows.find((row) => row.label === r.label)?.values[0] || 0
                  ),
                })),
              },
            },
          },
        ]
      : series
    : compare
      ? [compare, report]
      : [report];
  return (
    <>
      <Paper withBorder p={0} radius="lg" className={cards.summaryFrame}>
        <div className={cards.summaryGrid}>
          {metrics.map((m) => (
            <div key={m.label} className={cards.metric}>
              <Text size="sm" c="dimmed">
                {m.label}
              </Text>
              <Text fw={700} fz="xl" c={m.amount < 0 ? 'red.7' : 'dark.9'} title={money(m.amount)}>
                {short(m.amount)}
              </Text>
              <Text size="xs" c="dimmed">
                {m.hint}
              </Text>
            </div>
          ))}
        </div>
      </Paper>
      {report.unclassifiedCount > 0 && (
        <Alert color="orange">
          {t('equityChanges.unclassifiedWarning', { count: report.unclassifiedCount })}
        </Alert>
      )}
      {nonprofit && blocks.some((p) => p.hasOwner) && (
        <Alert color="orange">{label('review')}</Alert>
      )}
      <Paper withBorder radius="lg" p={0} className={classes.panel}>
        <Group className={styles.toolbar} justify="flex-end" bg="gray.0" px="lg" py="sm">
          <SegmentedControl
            aria-label={t('profitLoss.viewLabel')}
            radius="md"
            data={tabs}
            value={view}
            onChange={(v) => onChange(v as EquityView)}
          />
        </Group>
        <Stack gap={4} className={styles.reportHeading}>
          <Text size="sm" c="dimmed">
            {company}
          </Text>
          <Text size="lg" fw={700}>
            {report.title}
          </Text>
          <Text size="sm">
            {report.breakdown && `${label(report.breakdown)} · `}
            {range(report)}
            {compare && ` ${t('profitLoss.versus')} ${range(compare)}`}
          </Text>
          <Text size="xs" c="dimmed">
            {label('currency')}
          </Text>
        </Stack>
        {blocks.map((p, i) => {
          const table = p.tables[view];
          if (!table) return null;
          const details = view === 'accounts';
          const checkRows = [
            {
              name: label(nonprofit ? 'netClosing' : 'closing'),
              diff: p.checks.closing,
              ref: balance,
              value: p.closing,
            },
            {
              name: label(
                nonprofit
                  ? p.profit < 0
                    ? 'deficit'
                    : 'surplus'
                  : p.profit < 0
                    ? 'loss'
                    : 'profit'
              ),
              diff: p.checks.profit,
              ref: nonprofit ? t('profitLoss.nonprofitTitle') : t('catalog.incomeStatementTitle'),
              value: p.profit,
            },
            {
              name: label(nonprofit ? 'netOpening' : 'opening'),
              diff: p.checks.opening,
              ref: balance,
              value: p.opening.total,
            },
            {
              name: label('accounts'),
              diff: p.checks.details,
              ref: label('closing'),
              value: p.closing,
            },
          ];
          return (
            <div key={i}>
              {(compare || (series && !columnSummary)) && (
                <Text size="xs" fw={700} bg="primary.0" px="md" py="sm" tt="uppercase">
                  {series ? periodCaption(p) : label(i === 0 ? 'prior' : 'current')} · {range(p)}
                </Text>
              )}
              <ScrollArea>
                <Table
                  striped={false}
                  className={styles.table}
                  verticalSpacing="sm"
                  horizontalSpacing="md"
                >
                  <Table.Thead>
                    <Table.Tr>
                      {table.headers.map((h, j) => (
                        <Table.Th key={j} ta={j < (details ? 2 : 1) ? 'left' : 'right'}>
                          {view === 'summary' && !nonprofit && !columnSummary && j === 1
                            ? range(p)
                            : h}
                          {table.hints?.[j] && (
                            <Text size="xs" fw={400}>
                              {table.hints[j]}
                            </Text>
                          )}
                          {details && (j === 2 || j === 5) && (
                            <Text size="xs" fw={400}>
                              {date(j === 2 ? p.startDate : p.endDate)}
                            </Text>
                          )}
                          {nonprofit && p.hasReserve && !details && (j === 1 || j === 2) && (
                            <Text size="xs" fw={400}>
                              {label(j === 1 ? 'operating' : 'sinking')}
                            </Text>
                          )}
                        </Table.Th>
                      ))}
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {table.rows.map((r, j) => {
                      const link = r.id
                        ? `${routes.accountLedger.nonCashBank.replace(':idAccount', r.id)}?from=${
                            p.startDate
                          }&to=${p.endDate}`
                        : r.key === 'profit' && !columnSummary
                          ? `${routes.reports.incomeStatement}?from=${p.startDate}&to=${p.endDate}`
                          : null;
                      return (
                        <Table.Tr key={j} data-kind={r.kind} className={classes.line}>
                          {details && <Table.Td className={styles.code}>{r.code}</Table.Td>}
                          <Table.Td>
                            {link ? (
                              <Text
                                component={Link}
                                to={link}
                                size="sm"
                                c={r.id ? 'primary.7' : 'dark.9'}
                                fw={r.id ? 500 : 400}
                                className={styles.accountLink}
                              >
                                {r.label}
                              </Text>
                            ) : (
                              r.label
                            )}
                            {(r.key === 'opening' || r.key === 'closing') &&
                              ` · ${date(r.key === 'opening' ? p.startDate : p.endDate)}`}
                            {r.key === 'profit' && (view === 'matrix' || nonprofit) && (
                              <Text size="xs" c="dimmed">
                                {source}
                              </Text>
                            )}
                            {details && r.code === '–' && (
                              <Text size="xs" c="dimmed">
                                {label('unclosed')}
                              </Text>
                            )}
                            {!details &&
                              (nonprofit || view === 'matrix') &&
                              r.kind === 'normal' &&
                              r.key !== 'profit' &&
                              r.values.every((v) => v === 0) && (
                                <Text size="xs" c="dimmed">
                                  {label('empty')}
                                </Text>
                              )}
                          </Table.Td>
                          {r.values.map((v, k) => (
                            <Table.Td
                              key={k}
                              ta="right"
                              data-negative={v < 0 || undefined}
                              className={v < 0 ? styles.negative : undefined}
                            >
                              {columnSummary && r.key === 'profit' && series ? (
                                <Text
                                  component={Link}
                                  to={`${routes.reports.incomeStatement}?from=${series[k].startDate}&to=${series[k].endDate}`}
                                  size="sm"
                                  c={v < 0 ? 'red.7' : 'primary.7'}
                                >
                                  {money(v)}
                                </Text>
                              ) : (
                                money(v)
                              )}
                            </Table.Td>
                          ))}
                        </Table.Tr>
                      );
                    })}
                  </Table.Tbody>
                </Table>
              </ScrollArea>
              <EquitySources sources={p.sources} money={money} />
              <Stack gap={5} className={styles.note}>
                {checkRows
                  .filter((x) => x.diff !== 0 || x.name !== label('accounts'))
                  .map((x) => (
                    <Text key={x.name} size="xs" c={x.diff ? 'red.8' : 'dimmed'}>
                      {x.name} ·{' '}
                      {x.diff
                        ? `${label('difference')} (${x.ref})`
                        : t('equityChanges.match', { report: x.ref })}{' '}
                      · {money(x.diff || x.value)}
                    </Text>
                  ))}
                <Text size="xs" c="dimmed">
                  {label('change')} · {money(p.change)}
                </Text>
                <Text size="xs" c="dimmed">
                  {label(nonprofit ? 'netNote' : view === 'matrix' ? 'matrixNote' : 'reserveNote')}
                </Text>
              </Stack>
            </div>
          );
        })}
      </Paper>
    </>
  );
}

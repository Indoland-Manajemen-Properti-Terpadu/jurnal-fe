import { Group, Paper, Skeleton, Text, ThemeIcon } from '@mantine/core';
import { IconAlertTriangle, IconChartBar, IconClockHour4, IconLock } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { PayablesAging } from '@/module/purchases/domain/purchaseDocuments';
import { dueWithinSevenDays } from '@/module/purchases/domain/payablesReport';
import { overdueAmount } from '@/module/purchases/domain/payablesView';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';
import classes from './PayablesKpis.module.css';

interface PayablesKpisProps {
  data: PayablesAging;
  asOf: string;
  retentionTotal: number | undefined;
  retentionCount: number | undefined;
  retentionLoading: boolean;
}

/** Four live totals lead the report. Filters live with the table below. */
export const PayablesKpis = ({
  data,
  asOf,
  retentionTotal,
  retentionCount,
  retentionLoading,
}: Readonly<PayablesKpisProps>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const compactAmount = (amount: number) =>
    amount === 0
      ? formatAmount(0, data.precision)
      : new Intl.NumberFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
          style: 'currency',
          currency: 'IDR',
          notation: 'compact',
          maximumFractionDigits: 1,
        }).format(amount);
  const overdue = overdueAmount(data.totals);
  const dueSoon = data.invoices ? dueWithinSevenDays(data.invoices, asOf) : null;
  const overdueInvoices = data.invoices?.filter((invoice) => invoice.daysOverdue > 0);
  const oldestLate =
    overdueInvoices?.reduce((days, invoice) => Math.max(days, invoice.daysOverdue), 0) ?? 0;
  const cards = [
    {
      key: 'totalOwed',
      value: compactAmount(data.totals.totalRemaining),
      hint: t('reports.kpi.totalOwedHint', {
        count: data.totals.billCount,
        vendors: data.rows.length,
      }),
      icon: IconChartBar,
    },
    {
      key: 'overdue',
      value: compactAmount(overdue),
      hint:
        overdue === 0
          ? t('reports.kpi.overdueNone')
          : overdueInvoices
            ? t('reports.kpi.overdueCountHint', { count: overdueInvoices.length, days: oldestLate })
            : undefined,
      icon: IconAlertTriangle,
    },
    {
      key: 'dueWithin7',
      value: dueSoon ? compactAmount(dueSoon.amount) : null,
      hint: dueSoon ? t('reports.kpi.dueWithin7Hint', { count: dueSoon.count }) : undefined,
      icon: IconClockHour4,
    },
  ];

  return (
    <div className={classes.grid}>
      {cards.map((card) => (
        <Paper key={card.key} withBorder radius="md" p="md" className={classes.card}>
          <Group justify="space-between" align="flex-start" wrap="nowrap">
            <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
              {t(`reports.kpi.${card.key}`)}
            </Text>
            <ThemeIcon color="cyan" variant="light" radius="sm" size="md">
              <card.icon size={17} />
            </ThemeIcon>
          </Group>
          {card.value === null ? (
            <Text size="sm" c="dimmed" mt="xs">
              {t('reports.kpi.unavailable')}
            </Text>
          ) : (
            <Text size="lg" fw={700} className={classes.amount}>
              {card.value}
            </Text>
          )}
          {card.hint && (
            <Text size="xs" c="dimmed" mt="xs">
              {card.hint}
            </Text>
          )}
        </Paper>
      ))}
      <Paper withBorder radius="md" p="md" className={classes.card}>
        <Group justify="space-between" align="flex-start" wrap="nowrap">
          <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
            {t('reports.kpi.retention')}
          </Text>
          <ThemeIcon color="cyan" variant="light" radius="sm" size="md">
            <IconLock size={17} />
          </ThemeIcon>
        </Group>
        {retentionLoading ? (
          <Skeleton height={24} mt="xs" radius="sm" />
        ) : retentionTotal === undefined ? (
          <Text size="sm" c="dimmed" mt="xs">
            {t('reports.kpi.unavailable')}
          </Text>
        ) : (
          <Text size="lg" fw={700} className={classes.amount}>
            {compactAmount(retentionTotal)}
          </Text>
        )}
        {retentionCount !== undefined && !retentionLoading && (
          <Text size="xs" c="dimmed" mt="xs">
            {t('reports.kpi.retentionHint', { count: retentionCount })}
          </Text>
        )}
      </Paper>
    </div>
  );
};

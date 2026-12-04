import { Paper, Skeleton, Text, UnstyledButton } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { PayablesAging } from '@/module/purchases/domain/purchaseDocuments';
import {
  dueWithinSevenDays,
  type PayablesAgeFilter,
} from '@/module/purchases/domain/payablesReport';
import { overdueAmount } from '@/module/purchases/domain/payablesView';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';
import classes from './PayablesKpis.module.css';

interface PayablesKpisProps {
  data: PayablesAging;
  asOf: string;
  retentionTotal: number | undefined;
  retentionCount: number | undefined;
  retentionLoading: boolean;
  activeAge: PayablesAgeFilter;
  onAgeChange: (age: PayablesAgeFilter) => void;
  onOpenRetention: () => void;
}

/** Four live totals lead the report; selecting a payable total filters the details below. */
export const PayablesKpis = ({
  data,
  asOf,
  retentionTotal,
  retentionCount,
  retentionLoading,
  activeAge,
  onAgeChange,
  onOpenRetention,
}: Readonly<PayablesKpisProps>) => {
  const { t } = useTranslation('purchases');
  const overdue = overdueAmount(data.totals);
  const dueSoon = data.invoices ? dueWithinSevenDays(data.invoices, asOf) : null;
  const cards = [
    {
      key: 'totalOwed',
      value: formatAmount(data.totals.totalRemaining, data.precision),
      hint: t('reports.kpi.totalOwedHint', { count: data.totals.billCount }),
      active: activeAge === 'all',
      disabled: false,
      onClick: () => onAgeChange('all'),
    },
    {
      key: 'overdue',
      value: formatAmount(overdue, data.precision),
      hint: overdue === 0 ? t('reports.kpi.overdueNone') : undefined,
      active: activeAge === 'overdue',
      disabled: false,
      onClick: () => onAgeChange('overdue'),
    },
    {
      key: 'dueWithin7',
      value: dueSoon ? formatAmount(dueSoon.amount, data.precision) : null,
      hint: dueSoon ? t('reports.kpi.dueWithin7Hint', { count: dueSoon.count }) : undefined,
      active: activeAge === 'dueWithin7',
      disabled: dueSoon === null,
      onClick: () => onAgeChange('dueWithin7'),
    },
  ];

  return (
    <div className={classes.grid}>
      {cards.map((card) => (
        <UnstyledButton
          key={card.key}
          type="button"
          className={classes.action}
          disabled={card.disabled}
          aria-pressed={card.active}
          onClick={card.onClick}
        >
          <Paper
            withBorder
            radius="md"
            p="md"
            className={classes.card}
            data-active={card.active || undefined}
          >
            <Text size="xs" c="dimmed">
              {t(`reports.kpi.${card.key}`)}
            </Text>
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
        </UnstyledButton>
      ))}
      <UnstyledButton
        type="button"
        className={classes.action}
        aria-pressed={false}
        onClick={onOpenRetention}
      >
        <Paper withBorder radius="md" p="md" className={classes.card}>
          <Text size="xs" c="dimmed">
            {t('reports.kpi.retention')}
          </Text>
          {retentionLoading ? (
            <Skeleton height={24} mt="xs" radius="sm" />
          ) : retentionTotal === undefined ? (
            <Text size="sm" c="dimmed" mt="xs">
              {t('reports.kpi.unavailable')}
            </Text>
          ) : (
            <Text size="lg" fw={700} className={classes.amount}>
              {formatAmount(retentionTotal, data.precision)}
            </Text>
          )}
          {retentionCount !== undefined && !retentionLoading && (
            <Text size="xs" c="dimmed" mt="xs">
              {t('reports.kpi.retentionHint', { count: retentionCount })}
            </Text>
          )}
        </Paper>
      </UnstyledButton>
    </div>
  );
};

import { Group, Stack, Text, UnstyledButton } from '@mantine/core';
import { IconChartBar } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { bucketShares, type AgingBucketKey } from '@/module/purchases/domain/payablesView';
import type { PayablesAging, PayableInvoice } from '@/module/purchases/domain/purchaseDocuments';
import type { PayablesAgeFilter } from '@/module/purchases/domain/payablesReport';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';
import classes from './PayablesAgingBreakdown.module.css';

interface PayablesAgingBreakdownProps {
  totals: PayablesAging['totals'];
  invoices?: PayableInvoice[];
  precision?: number;
  activeAge: PayablesAgeFilter;
  onSelect: (age: AgingBucketKey) => void;
}

/** Five server-provided buckets remain visible and act as filters for both detail tables. */
export const PayablesAgingBreakdown = ({
  totals,
  invoices,
  precision,
  activeAge,
  onSelect,
}: Readonly<PayablesAgingBreakdownProps>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const percent = new Intl.NumberFormat(currentLanguage, {
    style: 'percent',
    maximumFractionDigits: 1,
  });

  return (
    <SectionCard
      icon={IconChartBar}
      title={t('reports.agingTitle')}
      subtitle={t('reports.agingSubtitle')}
      plain
    >
      <Stack gap="xs">
        <Group gap={0} wrap="nowrap" className={classes.bar} aria-hidden="true">
          {bucketShares(totals)
            .filter(({ amount }) => amount > 0)
            .map(({ key, share }) => (
              <div
                key={key}
                className={classes.segment}
                data-bucket={key}
                style={{ width: `${share * 100}%` }}
              />
            ))}
        </Group>
        {bucketShares(totals).map(({ key, amount, share }) => {
          const count = invoices?.filter((invoice) => {
            const late = invoice.daysOverdue;
            return key === 'current'
              ? late === 0
              : key === 'days1to30'
                ? late >= 1 && late <= 30
                : key === 'days31to60'
                  ? late >= 31 && late <= 60
                  : key === 'days61to90'
                    ? late >= 61 && late <= 90
                    : late > 90;
          }).length;
          return (
            <UnstyledButton
              key={key}
              type="button"
              className={classes.row}
              aria-pressed={activeAge === key}
              disabled={amount === 0}
              onClick={() => onSelect(key)}
            >
              <Group justify="space-between" wrap="nowrap" gap="xs" className={classes.rowContent}>
                <Text
                  size="sm"
                  fw={activeAge === key ? 700 : 500}
                  c={amount === 0 ? 'dimmed' : undefined}
                  className={classes.label}
                >
                  <span className={classes.dot} data-bucket={key} aria-hidden="true" />
                  {t(`reports.col.${key}`)}
                </Text>
                <Text size="xs" c="dimmed">
                  {count === undefined ? '—' : t('reports.invoiceCount', { count })}
                </Text>
                <Text size="sm" fw={600} className={classes.amount}>
                  {amount > 0 ? formatAmount(amount, precision) : '—'}
                </Text>
                <Text size="xs" c="dimmed" className={classes.share}>
                  {amount > 0 ? percent.format(share) : ''}
                </Text>
              </Group>
            </UnstyledButton>
          );
        })}
      </Stack>
    </SectionCard>
  );
};

import { Box, Paper, SimpleGrid, Text, Title, UnstyledButton } from '@mantine/core';
import { useTranslation } from '@/i18n';
import {
  displayLongDate,
  formatAgingCompactMoney,
  formatCount,
} from '@/module/reports/domain/reportFormat';
import {
  AGING_BUCKETS,
  type AgingBucket,
  type AgingOverview,
} from '@/module/reports/domain/agingReport.types';
import classes from '../../pages/AgingReportPage.module.css';

/** Totals of the report date and its aging buckets; choosing a bucket narrows the table. */
export function AgingSummary({
  overview,
  calculatingDate,
  bucket,
  onBucketChange,
}: {
  overview: AgingOverview;
  /** The date being calculated while `overview` still shows the previous one. */
  calculatingDate: string | null;
  bucket: AgingBucket | null;
  onBucketChange: (bucket: AgingBucket | null) => void;
}) {
  const { t, currentLanguage } = useTranslation('reports');
  const { kind, summary, aging } = overview;
  const money = (value: number) =>
    value === 0 ? '–' : formatAgingCompactMoney(value, currentLanguage);
  const invoices = (count: number) => t('aging.invoiceCount', { count: formatCount(count) });

  return (
    <Paper
      withBorder
      radius="lg"
      p="lg"
      className={classes.result}
      data-pending={calculatingDate !== null || undefined}
    >
      <Text size="sm" c="dimmed" mb="md" aria-live="polite" className={classes.status}>
        {calculatingDate
          ? t('aging.calculating', { date: displayLongDate(calculatingDate, currentLanguage) })
          : t('aging.asOfDate', { date: displayLongDate(overview.asOf, currentLanguage) })}
      </Text>
      <SimpleGrid cols={{ base: 2, sm: 3 }}>
        {[
          {
            label: t(`aging.${kind}.total`),
            value: money(summary.total),
            hint: invoices(summary.invoiceCount),
          },
          {
            label: t('aging.overdue'),
            value: money(summary.overdue.amount),
            hint: invoices(summary.overdue.count),
          },
          {
            label: kind === 'receivable' ? t('aging.customer') : t('aging.vendor'),
            value: formatCount(summary.partyCount),
          },
        ].map(({ label, value, hint }) => (
          <Box key={label}>
            <Text size="sm" c="dimmed">
              {label}
            </Text>
            <Title order={3} className={classes.summaryValue}>
              {value}
            </Title>
            {hint && (
              <Text size="xs" c="dimmed">
                {hint}
              </Text>
            )}
          </Box>
        ))}
      </SimpleGrid>
      <SimpleGrid cols={{ base: 1, md: 5 }} spacing="xs" mt="lg">
        {AGING_BUCKETS.map((key) => (
          <UnstyledButton
            key={key}
            className={classes.bucket}
            aria-pressed={bucket === key}
            // A chosen bucket stays clickable on a date where it is empty, so it can be released.
            disabled={aging[key].count === 0 && bucket !== key}
            onClick={() => onBucketChange(bucket === key ? null : key)}
          >
            <Text size="sm" className={classes.bucketLabel}>
              <span className={classes.bucketDot} data-bucket={key} aria-hidden="true" />
              {t(`aging.bucket.${key}`)}
            </Text>
            <Text fw={600} className={classes.bucketValue}>
              {money(aging[key].amount)}
            </Text>
            <Text size="xs" c="dimmed">
              {invoices(aging[key].count)}
            </Text>
          </UnstyledButton>
        ))}
      </SimpleGrid>
    </Paper>
  );
}

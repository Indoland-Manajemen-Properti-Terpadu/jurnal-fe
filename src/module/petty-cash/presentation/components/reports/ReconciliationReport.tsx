import { Group, Stack, Text } from '@mantine/core';
import { IconAlertTriangle, IconCircleCheck, IconScale } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { DocumentTable, TwoLine } from '@/module/petty-cash/presentation/components/DocumentTable';
import { DocumentNotice } from '@/module/petty-cash/presentation/components/DocumentDrawer';
import { ReportShell } from '@/module/petty-cash/presentation/components/reports/ReportShell';
import { useReconciliationReport } from '@/module/petty-cash/presentation/hooks/useReportQueries';

const sitePrecision = (precision?: number) =>
  typeof precision === 'number' && Number.isFinite(precision)
    ? Math.min(4, Math.max(0, Math.trunc(precision)))
    : 0;

const money = (amount: number, precision: number) =>
  new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: precision,
    maximumFractionDigits: precision,
  }).format(amount);

/** The server's expected GL, actual ledger and cash-book balances per fund. */
export function ReconciliationReport() {
  const { t } = useTranslation('pettyCash');
  const query = useReconciliationReport();
  const rows = query.data ?? [];

  return (
    <ReportShell
      title={t('reports.sections.reconciliation')}
      hint={t('reports.reconciliation.hint')}
    >
      {rows.some((row) => !row.isImprestBalanced) && (
        <DocumentNotice tone="warning">{t('reports.reconciliation.notBalanced')}</DocumentNotice>
      )}
      <DocumentTable
        filters={null}
        columns={[
          { key: 'fund', label: t('reports.reconciliation.columns.fund') },
          { key: 'pagu', label: t('reports.reconciliation.columns.pagu'), numeric: true },
          { key: 'gl', label: t('reports.reconciliation.columns.gl'), numeric: true },
          { key: 'cashBook', label: t('reports.reconciliation.columns.cashBook'), numeric: true },
          { key: 'status', label: t('reports.reconciliation.columns.status') },
        ]}
        items={query.data}
        rowKey={(row) => row.fund.id}
        cells={(row) => [
          <TwoLine
            key="fund"
            primary={`${row.fund.code} · ${row.fund.name}`}
            secondary={row.fund.accountNumber}
          />,
          money(row.pagu, sitePrecision(row.precision)),
          <TwoLine
            key="gl"
            primary={money(row.glBalance, sitePrecision(row.precision))}
            secondary={
              typeof row.expectedGlBalance === 'number'
                ? t('reports.reconciliation.expectedGlBalance', {
                    amount: money(row.expectedGlBalance, sitePrecision(row.precision)),
                  })
                : undefined
            }
          />,
          money(row.cashBookBalance, sitePrecision(row.precision)),
          <Stack key="status" gap={2}>
            <Group gap={6} wrap="nowrap">
              {row.isOk ? (
                <IconCircleCheck size={15} color="var(--mantine-color-teal-7)" />
              ) : (
                <IconAlertTriangle size={15} color="var(--mantine-color-orange-7)" />
              )}
              <Text size="sm" fw={500} c={row.isOk ? 'dark.8' : 'orange.8'}>
                {t(row.isOk ? 'reports.reconciliation.ok' : 'reports.reconciliation.notOk')}
              </Text>
            </Group>
            {row.glDifference !== 0 && (
              <Text size="xs" c="dimmed">
                {t('reports.reconciliation.glDifference', {
                  amount: money(row.glDifference, sitePrecision(row.precision)),
                })}
              </Text>
            )}
            {row.cashBookDifference !== 0 && (
              <Text size="xs" c="dimmed">
                {t('reports.reconciliation.cashBookDifference', {
                  amount: money(row.cashBookDifference, sitePrecision(row.precision)),
                })}
              </Text>
            )}
            {typeof row.postedAdvanceAmount === 'number' && (
              <Text size="xs" c="dimmed">
                {t('reports.reconciliation.postedAdvanceAmount', {
                  amount: money(row.postedAdvanceAmount, sitePrecision(row.precision)),
                })}
              </Text>
            )}
            {typeof row.postedVoucherAmount === 'number' && (
              <Text size="xs" c="dimmed">
                {t('reports.reconciliation.postedVoucherAmount', {
                  amount: money(row.postedVoucherAmount, sitePrecision(row.precision)),
                })}
              </Text>
            )}
          </Stack>,
        ]}
        minWidth={760}
        loading={query.isLoading}
        fetching={query.isFetching}
        stale={false}
        error={
          query.isError
            ? { title: t('reports.loadFailed'), error: query.error, onRetry: () => query.refetch() }
            : null
        }
        empty={{
          icon: <IconScale size={32} />,
          title: t('reports.emptyTitle'),
          description: t('reports.empty'),
        }}
      />
    </ReportShell>
  );
}

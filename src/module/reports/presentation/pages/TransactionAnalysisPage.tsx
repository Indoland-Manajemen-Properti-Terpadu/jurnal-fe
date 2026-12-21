import { useMemo, useState } from 'react';
import { Alert, Badge, Box, Group, Paper, Select, SimpleGrid, Stack, Text } from '@mantine/core';
import { IconInfoCircle, IconReportAnalytics } from '@tabler/icons-react';
import { AppShellLayout } from '@/components/AppShellLayout';
import { useTranslation } from '@/i18n';
import { formatCount, formatMoney } from '@/module/reports/domain/reportFormat';
import { ReportPageHeader } from '@/module/reports/presentation/components/shared/ReportPageHeader';
import { ReportSearchInput } from '@/module/reports/presentation/components/shared/ReportSearchInput';
import { ReportToolbar } from '@/module/reports/presentation/components/shared/ReportToolbar';
import { TransactionAnalysisBreakdown } from '@/module/reports/presentation/components/transaction-analysis/TransactionAnalysisBreakdown';
import { TransactionAnalysisDetails } from '@/module/reports/presentation/components/transaction-analysis/TransactionAnalysisDetails';
import { TransactionAnalysisMonthlyTrend } from '@/module/reports/presentation/components/transaction-analysis/TransactionAnalysisMonthlyTrend';
import { TransactionAnalysisTopRankings } from '@/module/reports/presentation/components/transaction-analysis/TransactionAnalysisTopRankings';
import {
  buildTransactionAnalysisReport,
  type TransactionAnalysisKind,
  type TransactionAnalysisMetric,
  type TransactionAnalysisSelection,
} from '@/module/reports/presentation/data/transactionAnalysisDemo';
import { transactionAnalysisDemoLines } from '@/module/reports/presentation/data/transactionAnalysisDemoLines';
import { useReportPeriod } from '@/module/reports/presentation/hooks/useReportPeriod';
import classes from './TransactionAnalysisPage.module.css';

interface TransactionAnalysisPageProps {
  kind: TransactionAnalysisKind;
}

const dayStart = (value: string) => new Date(`${value}T00:00:00`).getTime();

export default function TransactionAnalysisPage({ kind }: TransactionAnalysisPageProps) {
  const { t } = useTranslation('reports');
  const period = useReportPeriod('this_quarter');
  const [metric, setMetric] = useState<TransactionAnalysisMetric>('netAmount');
  const [search, setSearch] = useState('');
  const [selection, setSelection] = useState<TransactionAnalysisSelection | null>(null);
  const isSales = kind === 'sales';
  const partyLabel = t(isSales ? 'transactionAnalysis.customer' : 'transactionAnalysis.vendor');
  const title = t(isSales ? 'transactionAnalysis.salesTitle' : 'transactionAnalysis.purchasesTitle');
  const description = t(
    isSales ? 'transactionAnalysis.salesDescription' : 'transactionAnalysis.purchasesDescription'
  );
  const periodLines = useMemo(
    () =>
      transactionAnalysisDemoLines[kind].filter((line) => {
        const date = dayStart(line.date);
        return (
          date >= dayStart(period.period.startDate) && date <= dayStart(period.period.endDate)
        );
      }),
    [kind, period.period.endDate, period.period.startDate]
  );
  const partyReport = useMemo(
    () => buildTransactionAnalysisReport(periodLines, 'party', metric, search),
    [metric, periodLines, search]
  );
  const productReport = useMemo(
    () => buildTransactionAnalysisReport(periodLines, 'product', metric, search),
    [metric, periodLines, search]
  );
  const summary = useMemo(
    () => buildTransactionAnalysisReport(periodLines, 'party', 'netAmount', '').summary,
    [periodLines]
  );
  const selectedEntity = useMemo(() => {
    if (selection?.groupBy === 'party' && partyReport.rows.some((row) => row.name === selection.name)) {
      return selection;
    }
    if (
      selection?.groupBy === 'product' &&
      productReport.rows.some((row) => row.name === selection.name)
    ) {
      return selection;
    }
    if (partyReport.rows[0]) return { groupBy: 'party' as const, name: partyReport.rows[0].name };
    if (productReport.rows[0]) {
      return { groupBy: 'product' as const, name: productReport.rows[0].name };
    }
    return null;
  }, [partyReport.rows, productReport.rows, selection]);
  const selectedLines = useMemo(
    () =>
      periodLines.filter((line) =>
        selectedEntity?.groupBy === 'party'
          ? line.partyName === selectedEntity.name
          : selectedEntity?.groupBy === 'product' && line.productName === selectedEntity.name
      ),
    [periodLines, selectedEntity]
  );

  return (
    <AppShellLayout>
      <Box p={{ base: 'md', sm: 'xl' }}>
        <Stack gap="lg">
          <ReportPageHeader icon={IconReportAnalytics} title={title} description={description} />

          <ReportToolbar
            preset={period.preset}
            onPresetChange={period.selectPreset}
            draftPeriod={period.draftPeriod}
            onDraftPeriodChange={period.setDraftPeriod}
            appliedPeriod={period.period}
            onApplyPeriod={period.applyDraft}
            isFetching={false}
            hasData={periodLines.length > 0}
            extra={
              <Group gap="xs" align="flex-end" wrap="wrap" className={classes.filters}>
                <Select
                  size="sm"
                  label={t('transactionAnalysis.sortBy')}
                  value={metric}
                  onChange={(value) => {
                    if (value) setMetric(value as TransactionAnalysisMetric);
                  }}
                  data={[
                    { value: 'netAmount', label: t('transactionAnalysis.rankByAmount') },
                    { value: 'quantity', label: t('transactionAnalysis.rankByQuantity') },
                    { value: 'documentCount', label: t('transactionAnalysis.rankByDocuments') },
                  ]}
                  allowDeselect={false}
                  w={{ base: '100%', xs: 190 }}
                />
                <ReportSearchInput
                  value={search}
                  onChange={setSearch}
                  placeholder={t('transactionAnalysis.searchPlaceholder')}
                />
              </Group>
            }
          />

          <Alert
            color="primary"
            variant="light"
            icon={<IconInfoCircle size={18} />}
            title={t('transactionAnalysis.sampleTitle')}
            radius="lg"
          >
            <Text size="sm">{t('transactionAnalysis.sampleDescription')}</Text>
          </Alert>

          <Paper withBorder radius="lg" p="sm" bg="white">
            <SimpleGrid cols={{ base: 2, sm: 4 }} spacing="xs">
              {[
                [t('transactionAnalysis.totalNet'), formatMoney(summary.netAmount, 0)],
                [t('transactionAnalysis.totalDiscount'), formatMoney(summary.discountAmount, 0)],
                [t('transactionAnalysis.totalReturns'), formatMoney(summary.returnAmount, 0)],
                [t('transactionAnalysis.totalDocuments'), formatCount(summary.documentCount)],
              ].map(([label, value]) => (
                <Box key={label} p="sm" bg="gray.0" className={classes.summaryMetric}>
                  <Text size="xs" c="dimmed" lineClamp={1}>
                    {label}
                  </Text>
                  <Text size="md" fw={700} className={classes.numeric} mt={4}>
                    {value}
                  </Text>
                </Box>
              ))}
            </SimpleGrid>
          </Paper>

          <TransactionAnalysisTopRankings
            kind={kind}
            lines={periodLines}
            search={search}
            metric={metric}
            selected={selectedEntity}
            onSelect={setSelection}
          />

          <TransactionAnalysisBreakdown
            kind={kind}
            lines={selectedLines}
            selection={selectedEntity}
            partyLabel={partyLabel}
          />

          <TransactionAnalysisMonthlyTrend lines={periodLines} />

          <TransactionAnalysisDetails
            lines={selectedLines}
            isSales={isSales}
            selectedName={selectedEntity?.name}
          />

          {kind === 'purchases' && (
            <Group gap="xs" align="flex-start" className={classes.accountingNote}>
              <Badge variant="light" color="gray">
                {t('transactionAnalysis.noteLabel')}
              </Badge>
              <Text size="xs" c="dimmed" className={classes.noteText}>
                {t('transactionAnalysis.purchaseAccountingHint')}
              </Text>
            </Group>
          )}
        </Stack>
      </Box>
    </AppShellLayout>
  );
}

import { Box, Group, Paper, Progress, Stack, Text, Title } from '@mantine/core';
import { useTranslation } from '@/i18n';
import { formatCount, formatMoney } from '@/module/reports/domain/reportFormat';
import {
  buildTransactionAnalysisMonthlyTrend,
  type TransactionAnalysisDemoLine,
} from '@/module/reports/presentation/data/transactionAnalysisDemo';
import classes from './TransactionAnalysisMonthlyTrend.module.css';

export function TransactionAnalysisMonthlyTrend({ lines }: { lines: TransactionAnalysisDemoLine[] }) {
  const { t, currentLanguage } = useTranslation('reports');
  const months = buildTransactionAnalysisMonthlyTrend(lines);
  const maxValue = Math.max(...months.map((month) => month.netAmount), 0);
  const monthName = (value: string) =>
    new Date(`${value}-01T00:00:00`).toLocaleDateString(
      currentLanguage === 'en' ? 'en-US' : 'id-ID',
      { month: 'long', year: 'numeric' }
    );

  return (
    <Paper withBorder radius="lg" p="md" bg="white">
      <Box mb="md">
        <Title order={5}>{t('transactionAnalysis.monthlyTrendTitle')}</Title>
        <Text size="xs" c="dimmed" mt={4}>
          {t('transactionAnalysis.monthlyTrendDescription')}
        </Text>
      </Box>
      {months.length ? (
        <Stack gap="md">
          {months.map((month) => (
            <Box key={month.month}>
              <Group justify="space-between" align="center" gap="xs" wrap="wrap">
                <Text size="sm" fw={600}>
                  {monthName(month.month)}
                </Text>
                <Group gap="md" wrap="wrap" className={classes.metrics}>
                  <Text size="xs" c="dimmed">
                    {t('transactionAnalysis.documentsCount', {
                      count: formatCount(month.documentCount),
                    })}
                  </Text>
                  <Text size="sm" fw={700} className={classes.numeric}>
                    {formatMoney(month.netAmount, 0)}
                  </Text>
                </Group>
              </Group>
              <Progress
                mt={6}
                value={maxValue ? (month.netAmount / maxValue) * 100 : 0}
                size="sm"
                color="primary"
                aria-label={`${monthName(month.month)}: ${formatMoney(month.netAmount, 0)}`}
              />
              <Text size="xs" c="dimmed" mt={4}>
                {t('transactionAnalysis.monthlyReturnValue', {
                  value: formatMoney(month.returnAmount, 0),
                })}
              </Text>
            </Box>
          ))}
        </Stack>
      ) : (
        <Text size="sm" c="dimmed">
          {t('transactionAnalysis.emptyDescription')}
        </Text>
      )}
    </Paper>
  );
}

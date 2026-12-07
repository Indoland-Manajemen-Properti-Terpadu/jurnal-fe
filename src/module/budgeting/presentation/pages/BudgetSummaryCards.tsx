import { Badge, Box, Divider, Grid, Group, Paper, Stack, Text } from '@mantine/core';
import { IconInfoCircle } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { BudgetMetrics } from './budgetReportMath';
import styles from './BudgetSummaryCards.module.css';

type Props = {
  revenue: BudgetMetrics;
  expense: BudgetMetrics;
  net: BudgetMetrics;
  selectedPeriod: string;
  money: (value: number) => string;
};

export function BudgetSummaryCards({ revenue, expense, net, selectedPeriod, money }: Props) {
  const { t } = useTranslation('budgeting');
  const revenueStatus =
    revenue.planned === 0 && revenue.actual !== 0
      ? t('unplanned')
      : revenue.variance > 0
        ? t('aboveBudget')
        : revenue.variance < 0
          ? t('belowTarget')
          : t('targetReached');
  const expenseStatus =
    expense.planned === 0 && expense.actual !== 0
      ? t('expenseUnbudgeted')
      : expense.variance < 0
        ? t('overBudget')
        : expense.planned > 0 && expense.actual >= expense.planned * 0.9
          ? t('nearLimit')
          : t('withinBudget');

  return (
    <Paper withBorder radius="lg" p={0}>
      <Stack gap={0}>
        <Group justify="space-between" p="md" wrap="wrap">
          <div>
            <Text fw={700}>{t('budgetSummary')}</Text>
            <Text size="sm" c="dimmed">
              {t('budgetSummaryHelp')}
            </Text>
          </div>
          <Text fw={700}>{selectedPeriod}</Text>
        </Group>
        <Divider />
        <Grid gutter={0}>
          <Grid.Col span={{ base: 12, md: 5 }}>
            <Stack gap="xs" p="md" h="100%">
              <Text fw={700}>{t('netProfit')}</Text>
              <Text size="sm" c="dimmed">
                {t('netProfitDescription')}
              </Text>
              <Box mt="auto">
                <Text size="sm" c="dimmed">
                  {t('actual')}
                </Text>
                <Text
                  fw={800}
                  fz={{ base: 'xl', sm: 30 }}
                  c={net.variance < 0 ? 'red.7' : 'green.7'}
                >
                  {money(net.actual)}
                </Text>
                <Group mt="md" justify="space-between" wrap="wrap">
                  <Stack gap={0}>
                    <Text size="xs" c="dimmed">
                      {t('amount')}
                    </Text>
                    <Text fw={600}>{money(net.planned)}</Text>
                  </Stack>
                  <Stack gap={0} align="flex-end">
                    <Text size="xs" c="dimmed">
                      {t('variance')}
                    </Text>
                    <Text fw={700} c={net.variance < 0 ? 'red.7' : 'green.7'}>
                      {money(net.variance)}
                    </Text>
                  </Stack>
                </Group>
              </Box>
            </Stack>
          </Grid.Col>
          <Grid.Col span={{ base: 12, md: 7 }}>
            <Stack gap={0} h="100%">
              <MetricPanel
                title={t('revenue')}
                status={revenueStatus}
                metrics={revenue}
                money={money}
              />
              <Divider />
              <MetricPanel
                title={t('expense')}
                status={expenseStatus}
                metrics={expense}
                money={money}
              />
            </Stack>
          </Grid.Col>
        </Grid>
        <Group gap="sm" p="md" wrap="nowrap" align="flex-start" className={styles.explanation}>
          <IconInfoCircle size={18} className={styles.explanationIcon} aria-hidden="true" />
          <Text size="sm">{t('varianceHelp')}</Text>
        </Group>
      </Stack>
    </Paper>
  );
}

type MetricPanelProps = {
  title: string;
  status: string;
  metrics: BudgetMetrics;
  money: (value: number) => string;
};

function MetricPanel({ title, status, metrics, money }: MetricPanelProps) {
  const { t } = useTranslation('budgeting');
  const unfavorable = metrics.variance < 0;
  return (
    <Group justify="space-between" align="center" p="md" wrap="wrap" gap="lg" style={{ flex: 1 }}>
      <Stack gap={4}>
        <Group gap="xs">
          <Text fw={700}>{title}</Text>
          <Badge
            color={unfavorable ? 'red' : metrics.variance > 0 ? 'green' : 'gray'}
            variant="light"
          >
            {status}
          </Badge>
        </Group>
        <Text size="xs" c="dimmed">
          {t('actual')}
        </Text>
        <Text fw={800} fz="xl" c={unfavorable ? 'red.7' : undefined}>
          {money(metrics.actual)}
        </Text>
      </Stack>
      <Stack gap="xs" miw={145}>
        <Group justify="space-between" gap="md">
          <Text size="xs" c="dimmed">
            {t('amount')}
          </Text>
          <Text fw={600}>{money(metrics.planned)}</Text>
        </Group>
        <Group justify="space-between" gap="md">
          <Text size="xs" c="dimmed">
            {t('variance')}
          </Text>
          <Text fw={700} c={unfavorable ? 'red.7' : 'green.7'}>
            {money(metrics.variance)}
          </Text>
        </Group>
      </Stack>
    </Group>
  );
}

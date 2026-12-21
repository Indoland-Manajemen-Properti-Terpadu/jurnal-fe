import {
  Badge,
  Box,
  Group,
  Paper,
  Progress,
  SimpleGrid,
  Stack,
  Text,
  Title,
  UnstyledButton,
} from '@mantine/core';
import { useTranslation } from '@/i18n';
import { formatAmount, formatCount, formatMoney } from '@/module/reports/domain/reportFormat';
import {
  buildTransactionAnalysisReport,
  type TransactionAnalysisDemoLine,
  type TransactionAnalysisKind,
  type TransactionAnalysisMetric,
  type TransactionAnalysisSelection,
} from '@/module/reports/presentation/data/transactionAnalysisDemo';
import classes from './TransactionAnalysisTopRankings.module.css';

interface Props {
  kind: TransactionAnalysisKind;
  lines: TransactionAnalysisDemoLine[];
  search: string;
  metric: TransactionAnalysisMetric;
  selected: TransactionAnalysisSelection | null;
  onSelect: (selection: TransactionAnalysisSelection) => void;
}

export function TransactionAnalysisTopRankings({
  kind,
  lines,
  search,
  metric,
  selected,
  onSelect,
}: Props) {
  const { t } = useTranslation('reports');
  const isSales = kind === 'sales';
  const rankings = [
    {
      groupBy: 'party' as const,
      title: t(isSales ? 'transactionAnalysis.customer' : 'transactionAnalysis.vendor'),
      report: buildTransactionAnalysisReport(lines, 'party', metric, search),
    },
    {
      groupBy: 'product' as const,
      title: t('transactionAnalysis.product'),
      report: buildTransactionAnalysisReport(lines, 'product', metric, search),
    },
  ];

  return (
    <SimpleGrid cols={{ base: 1, lg: 2 }} spacing="md">
      {rankings.map(({ groupBy, title, report }) => {
        const maxValue = Math.max(...report.rows.map((row) => row[metric]), 0);
        const valueLabel = (row: (typeof report.rows)[number]) => {
          if (metric === 'quantity') return formatAmount(row.quantity, 0);
          if (metric === 'documentCount') return formatCount(row.documentCount);
          return formatMoney(row.netAmount, 0);
        };
        return (
          <Paper key={groupBy} withBorder radius="lg" p="md" bg="white">
            <Group justify="space-between" align="flex-start" mb="md" gap="xs">
              <Box>
                <Title order={5}>
                  {t('transactionAnalysis.topRanked', { name: title })}
                </Title>
                <Text size="xs" c="dimmed" mt={4}>
                  {t('transactionAnalysis.rankingByMetric', {
                    metric: t(
                      metric === 'quantity'
                        ? 'transactionAnalysis.rankByQuantity'
                        : metric === 'documentCount'
                          ? 'transactionAnalysis.rankByDocuments'
                          : 'transactionAnalysis.rankByAmount'
                    ),
                  })}
                </Text>
              </Box>
              <Badge variant="light" color="primary">
                {t('transactionAnalysis.topFive')}
              </Badge>
            </Group>
            {report.rows.length ? (
              <Stack gap="xs">
                {report.rows.slice(0, 5).map((row, index) => (
                  <UnstyledButton
                    key={row.id}
                    type="button"
                    className={classes.rankButton}
                    data-selected={selected?.groupBy === groupBy && selected.name === row.name}
                    aria-pressed={selected?.groupBy === groupBy && selected.name === row.name}
                    aria-label={t('transactionAnalysis.selectRanking', {
                      name: row.name,
                      group: title,
                    })}
                    onClick={() => onSelect({ groupBy, name: row.name })}
                  >
                    <Group justify="space-between" align="center" gap="xs" wrap="nowrap">
                      <Group gap="xs" wrap="nowrap" className={classes.entry}>
                        <Badge size="sm" variant={index === 0 ? 'filled' : 'light'} color="primary">
                          {index + 1}
                        </Badge>
                        <Text size="sm" fw={600} lineClamp={1}>
                          {row.name}
                        </Text>
                      </Group>
                      <Text size="sm" fw={700} className={classes.numeric}>
                        {valueLabel(row)}
                      </Text>
                    </Group>
                    <Progress
                      mt={6}
                      ml={36}
                      value={maxValue ? (row[metric] / maxValue) * 100 : 0}
                      size="xs"
                      color="primary"
                    />
                    <Text size="xs" c="dimmed" mt={4} ml={36}>
                      {t('transactionAnalysis.rankingMeta', {
                        quantity: formatAmount(row.quantity, 0),
                        documents: formatCount(row.documentCount),
                      })}
                    </Text>
                  </UnstyledButton>
                ))}
              </Stack>
            ) : (
              <Text size="sm" c="dimmed">
                {t('transactionAnalysis.emptyDescription')}
              </Text>
            )}
            <Text size="xs" c="dimmed" mt="md">
              {t('transactionAnalysis.selectForDetails')}
            </Text>
          </Paper>
        );
      })}
    </SimpleGrid>
  );
}

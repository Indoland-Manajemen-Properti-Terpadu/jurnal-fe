import { Badge, Box, Group, Paper, Table, Text, Title } from '@mantine/core';
import { EmptyState } from '@/components/EmptyState';
import { useTranslation } from '@/i18n';
import { formatAmount, formatCount, formatMoney } from '@/module/reports/domain/reportFormat';
import {
  buildTransactionAnalysisReport,
  type TransactionAnalysisDemoLine,
  type TransactionAnalysisKind,
  type TransactionAnalysisSelection,
} from '@/module/reports/presentation/data/transactionAnalysisDemo';
import classes from './TransactionAnalysisBreakdown.module.css';

interface Props {
  kind: TransactionAnalysisKind;
  lines: TransactionAnalysisDemoLine[];
  selection: TransactionAnalysisSelection | null;
  partyLabel: string;
}

export function TransactionAnalysisBreakdown({ kind, lines, selection, partyLabel }: Props) {
  const { t } = useTranslation('reports');
  const oppositeGroup = selection?.groupBy === 'party' ? 'product' : 'party';
  const report = buildTransactionAnalysisReport(lines, oppositeGroup, 'netAmount', '');
  const relatedLabel = oppositeGroup === 'party' ? partyLabel : t('transactionAnalysis.product');
  const description = t(
    selection?.groupBy === 'product'
      ? 'transactionAnalysis.breakdownProductDescription'
      : 'transactionAnalysis.breakdownPartyDescription'
  );
  const isSales = kind === 'sales';

  return (
    <Paper withBorder radius="lg" p={0} bg="white">
      <Box p="md" className={classes.heading}>
        <Group justify="space-between" align="flex-start" wrap="wrap" gap="sm">
          <Box>
            <Title order={5}>
              {t('transactionAnalysis.breakdownTitle', {
                name: selection?.name ?? t('transactionAnalysis.selectionFallback'),
              })}
            </Title>
            <Text size="xs" c="dimmed" mt={4}>
              {description}
            </Text>
          </Box>
          {selection && (
            <Group gap="xs" wrap="wrap" className={classes.summary}>
              <Badge variant="light" color="primary">
                {t('transactionAnalysis.documentsCount', {
                  count: formatCount(report.summary.documentCount),
                })}
              </Badge>
              <Text size="sm" fw={700} className={classes.numeric}>
                {formatMoney(report.summary.netAmount, 0)}
              </Text>
            </Group>
          )}
        </Group>
      </Box>

      <Box className={classes.tableFrame}>
        <Table miw={820} horizontalSpacing="md" verticalSpacing="sm">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{relatedLabel}</Table.Th>
              <Table.Th ta="right">{t('transactionAnalysis.documents')}</Table.Th>
              <Table.Th ta="right">{t('transactionAnalysis.quantity')}</Table.Th>
              <Table.Th ta="right">{t('transactionAnalysis.grossValue')}</Table.Th>
              <Table.Th ta="right">{t('transactionAnalysis.discount')}</Table.Th>
              <Table.Th ta="right">{t('transactionAnalysis.returns')}</Table.Th>
              <Table.Th ta="right">{t('transactionAnalysis.netValue')}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {report.rows.length ? (
              report.rows.map((row) => (
                <Table.Tr key={row.id}>
                  <Table.Td fw={600}>{row.name}</Table.Td>
                  <Table.Td ta="right" className={classes.numeric}>
                    {formatCount(row.documentCount)}
                  </Table.Td>
                  <Table.Td ta="right" className={classes.numeric}>
                    {formatAmount(row.quantity, 0)}
                  </Table.Td>
                  <Table.Td ta="right" className={classes.numeric}>
                    {formatMoney(row.grossAmount, 0)}
                  </Table.Td>
                  <Table.Td ta="right" className={classes.numeric}>
                    {formatMoney(row.discountAmount, 0)}
                  </Table.Td>
                  <Table.Td ta="right" className={classes.numeric}>
                    {formatMoney(row.returnAmount, 0)}
                  </Table.Td>
                  <Table.Td ta="right" fw={700} className={classes.numeric}>
                    {formatMoney(row.netAmount, 0)}
                  </Table.Td>
                </Table.Tr>
              ))
            ) : (
              <Table.Tr>
                <Table.Td colSpan={7}>
                  <EmptyState
                    title={t('transactionAnalysis.emptyTitle')}
                    description={t('transactionAnalysis.emptyDescription')}
                    py="md"
                  />
                </Table.Td>
              </Table.Tr>
            )}
          </Table.Tbody>
          {report.rows.length > 0 && (
            <Table.Tfoot>
              <Table.Tr className={classes.totalRow}>
                <Table.Td>{t('transactionAnalysis.total')}</Table.Td>
                <Table.Td ta="right" className={classes.numeric}>
                  {formatCount(report.summary.documentCount)}
                </Table.Td>
                <Table.Td ta="right" className={classes.numeric}>
                  {formatAmount(report.summary.quantity, 0)}
                </Table.Td>
                <Table.Td ta="right" className={classes.numeric}>
                  {formatMoney(report.summary.grossAmount, 0)}
                </Table.Td>
                <Table.Td ta="right" className={classes.numeric}>
                  {formatMoney(report.summary.discountAmount, 0)}
                </Table.Td>
                <Table.Td ta="right" className={classes.numeric}>
                  {formatMoney(report.summary.returnAmount, 0)}
                </Table.Td>
                <Table.Td ta="right" className={classes.numeric}>
                  {formatMoney(report.summary.netAmount, 0)}
                </Table.Td>
              </Table.Tr>
            </Table.Tfoot>
          )}
        </Table>
      </Box>
      <Text size="xs" c="dimmed" p="md" className={classes.footnote}>
        {t(
          isSales
            ? 'transactionAnalysis.salesBreakdownHint'
            : 'transactionAnalysis.purchaseBreakdownHint'
        )}
      </Text>
    </Paper>
  );
}

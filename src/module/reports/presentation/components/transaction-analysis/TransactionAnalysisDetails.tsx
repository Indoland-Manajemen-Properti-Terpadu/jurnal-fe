import { Box, Paper, Table, Text, Title } from '@mantine/core';
import { EmptyState } from '@/components/EmptyState';
import { useTranslation } from '@/i18n';
import { displayDate, formatAmount, formatMoney } from '@/module/reports/domain/reportFormat';
import type { TransactionAnalysisDemoLine } from '@/module/reports/presentation/data/transactionAnalysisDemo';
import classes from './TransactionAnalysisDetails.module.css';

interface Props {
  lines: TransactionAnalysisDemoLine[];
  isSales: boolean;
  selectedName?: string;
}

export function TransactionAnalysisDetails({ lines, isSales, selectedName }: Props) {
  const { t } = useTranslation('reports');
  const visibleLines = [...lines].sort((left, right) => right.date.localeCompare(left.date));
  const title = selectedName
    ? t('transactionAnalysis.transactionDetailsTitleFor', { name: selectedName })
    : t('transactionAnalysis.transactionDetailsTitle');
  const description = selectedName
    ? t('transactionAnalysis.transactionDetailsDescriptionFor')
    : t('transactionAnalysis.transactionDetailsDescription');

  return (
    <Paper withBorder radius="lg" p={0} bg="white">
      <Box p="md" className={classes.heading}>
        <Title order={5}>{title}</Title>
        <Text size="xs" c="dimmed" mt={4}>
          {description}
        </Text>
      </Box>
      <Box className={classes.tableFrame}>
        <Table miw={1000} horizontalSpacing="md" verticalSpacing="sm">
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{t('transactionAnalysis.date')}</Table.Th>
              <Table.Th>{t('transactionAnalysis.sourceDocument')}</Table.Th>
              <Table.Th>{t(isSales ? 'transactionAnalysis.customer' : 'transactionAnalysis.vendor')}</Table.Th>
              <Table.Th>{t('transactionAnalysis.product')}</Table.Th>
              <Table.Th ta="right">{t('transactionAnalysis.quantity')}</Table.Th>
              <Table.Th ta="right">{t('transactionAnalysis.discount')}</Table.Th>
              <Table.Th ta="right">{t('transactionAnalysis.returns')}</Table.Th>
              <Table.Th ta="right">{t('transactionAnalysis.netValue')}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {visibleLines.length ? (
              visibleLines.map((line) => (
                <Table.Tr key={line.documentNumber}>
                  <Table.Td>{displayDate(line.date)}</Table.Td>
                  <Table.Td fw={600}>{line.documentNumber}</Table.Td>
                  <Table.Td>{line.partyName}</Table.Td>
                  <Table.Td>{line.productName}</Table.Td>
                  <Table.Td ta="right" className={classes.numeric}>
                    {formatAmount(line.quantity, 0)}
                  </Table.Td>
                  <Table.Td ta="right" className={classes.numeric}>
                    {formatMoney(line.discountAmount, 0)}
                  </Table.Td>
                  <Table.Td ta="right" className={classes.numeric}>
                    {formatMoney(line.returnAmount, 0)}
                  </Table.Td>
                  <Table.Td ta="right" fw={700} className={classes.numeric}>
                    {formatMoney(line.grossAmount - line.discountAmount - line.returnAmount, 0)}
                  </Table.Td>
                </Table.Tr>
              ))
            ) : (
              <Table.Tr>
                <Table.Td colSpan={8}>
                  <EmptyState
                    title={t('transactionAnalysis.emptyTitle')}
                    description={t('transactionAnalysis.emptyDescription')}
                    py="md"
                  />
                </Table.Td>
              </Table.Tr>
            )}
          </Table.Tbody>
        </Table>
      </Box>
    </Paper>
  );
}

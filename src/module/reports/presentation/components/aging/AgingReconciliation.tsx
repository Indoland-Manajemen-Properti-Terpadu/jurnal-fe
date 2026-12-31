import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Group,
  Modal,
  Pagination,
  Skeleton,
  Stack,
  Table,
  Text,
  ThemeIcon,
} from '@mantine/core';
import { useQuery } from '@tanstack/react-query';
import { IconAlertTriangle, IconCircleCheck } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import { displayDate } from '@/module/reports/domain/reportFormat';
import type { AgingKind, AgingReport } from '@/module/reports/domain/agingReport.types';
import { agingReportApi } from '@/module/reports/infrastructure/agingReportApi';
import classes from '../../pages/AgingReportPage.module.css';

export function AgingReconciliation({
  report,
  kind,
  canViewLedger,
  money,
}: {
  report: Pick<AgingReport, 'asOf' | 'reconciliation'> & { warnings?: string[] };
  kind: AgingKind;
  canViewLedger: boolean;
  money: (value: number) => string;
}) {
  const { t } = useTranslation('reports');
  const matched = report.reconciliation.status === 'MATCHED';
  const [opened, setOpened] = useState(false);
  const [journalPage, setJournalPage] = useState(1);
  const isSummary = !report.reconciliation.journals;
  const detailQuery = useQuery({
    queryKey: ['aging-report', kind, report.asOf, 'reconciliation'],
    queryFn: ({ signal }) =>
      agingReportApi.getReport(
        { kind, asOf: report.asOf, groupBy: 'party', detail: 'full' },
        signal
      ),
    enabled: opened && isSummary,
    staleTime: 60_000,
  });
  const detail = (isSummary && detailQuery.data) || report;
  const { reconciliation } = detail;
  const journals = reconciliation.journals ?? [];
  const journalPageCount = Math.ceil(journals.length / 50);
  const amount = (value?: number) => (typeof value === 'number' ? money(value) : '–');
  const warnings = detail.warnings ?? [];
  const warningCounts = warnings.reduce((counts, warning) => {
    counts.set(warning, (counts.get(warning) ?? 0) + 1);
    return counts;
  }, new Map<string, number>());

  return (
    <Box className={classes.reconciliation}>
      <Group gap="sm" align="flex-start" wrap="nowrap">
        <ThemeIcon size={32} radius="xl" variant="light" color={matched ? 'teal' : 'orange'}>
          {matched ? <IconCircleCheck size={18} /> : <IconAlertTriangle size={18} />}
        </ThemeIcon>
        <Box className={classes.reconciliationBody}>
          <Text size="sm" fw={600}>
            {t('aging.reconciliationTitle')}
          </Text>
          <Text size="sm" c="dimmed">
            {matched
              ? t(`aging.${kind}.matched`, {
                  date: displayDate(report.asOf),
                  amount: money(report.reconciliation.ledgerBalance),
                })
              : t(`aging.${kind}.difference`, {
                  date: displayDate(report.asOf),
                  amount: money(report.reconciliation.difference),
                })}
          </Text>
          {canViewLedger && (
            <Button variant="subtle" size="xs" px={0} onClick={() => setOpened(true)}>
              {t('aging.reconciliationDetails')}
            </Button>
          )}
        </Box>
      </Group>
      <Modal
        opened={opened}
        onClose={() => setOpened(false)}
        title={t('aging.reconciliationDetails')}
        size="xl"
      >
        <Stack gap="lg">
          <Group justify="space-between">
            <Text>{t('aging.invoiceBalance')}</Text>
            <Text fw={600}>{money(reconciliation.invoiceBalance)}</Text>
          </Group>
          <Group justify="space-between">
            <Text>{t('aging.ledgerBalance')}</Text>
            <Text fw={600}>{money(reconciliation.ledgerBalance)}</Text>
          </Group>
          <Group justify="space-between">
            <Text>{t('aging.difference')}</Text>
            <Text fw={600}>{money(reconciliation.difference)}</Text>
          </Group>
          {typeof reconciliation.explainedDifference === 'number' && (
            <Group justify="space-between">
              <Text>{t('aging.explainedDifference')}</Text>
              <Text>{money(reconciliation.explainedDifference)}</Text>
            </Group>
          )}
          {typeof reconciliation.unexplainedDifference === 'number' && (
            <Group justify="space-between">
              <Text>{t('aging.unexplainedDifference')}</Text>
              <Text>{money(reconciliation.unexplainedDifference)}</Text>
            </Group>
          )}
          <Box>
            <Text fw={600} mb="xs">
              {t('aging.controlAccounts')}
            </Text>
            <Table.ScrollContainer minWidth={400}>
              <Table striped>
                <Table.Thead>
                  <Table.Tr>
                    <Table.Th>{t('aging.accountNumber')}</Table.Th>
                    <Table.Th>{t('aging.account')}</Table.Th>
                  </Table.Tr>
                </Table.Thead>
                <Table.Tbody>
                  {reconciliation.accounts.map((account, index) => (
                    <Table.Tr key={account.id ?? `${account.accountNumber}-${index}`}>
                      <Table.Td>{account.accountNumber ?? '–'}</Table.Td>
                      <Table.Td>{account.name ?? account.label ?? '–'}</Table.Td>
                    </Table.Tr>
                  ))}
                </Table.Tbody>
              </Table>
            </Table.ScrollContainer>
          </Box>
          {isSummary && detailQuery.isPending && (
            <Skeleton height={160} radius="md" aria-label={t('aging.loadingDetails')} />
          )}
          {isSummary && detailQuery.isError && (
            <Alert color="red" title={t('aging.loadFailed')}>
              <Group justify="space-between">
                <Text size="sm">{detailQuery.error.message}</Text>
                <Button variant="light" color="red" onClick={() => detailQuery.refetch()}>
                  {t('aging.retry')}
                </Button>
              </Group>
            </Alert>
          )}
          {journals.length > 0 && (
            <Box>
              <Text fw={600} mb="xs">
                {t('aging.relatedJournals')}
              </Text>
              <Table.ScrollContainer minWidth={900}>
                <Table striped>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>{t('aging.date')}</Table.Th>
                      <Table.Th>{t('aging.journal')}</Table.Th>
                      <Table.Th>{t('aging.accountNumber')}</Table.Th>
                      <Table.Th ta="right">{t('aging.debit')}</Table.Th>
                      <Table.Th ta="right">{t('aging.credit')}</Table.Th>
                      <Table.Th ta="right">{t('aging.amount')}</Table.Th>
                      <Table.Th ta="right">{t('aging.contribution')}</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {journals
                      .slice((journalPage - 1) * 50, journalPage * 50)
                      .map((journal, index) => {
                        const id = journal.journalId ?? journal.id;
                        return (
                          <Table.Tr key={`${id ?? 'journal'}-${index}`}>
                            <Table.Td>{displayDate(journal.journalDate ?? journal.date)}</Table.Td>
                            <Table.Td>
                              {id ? (
                                <Text
                                  component={Link}
                                  to={routes.journalEntries.detail.replace(':idTransaction', id)}
                                >
                                  {journal.transactionNumber ?? journal.label ?? id}
                                </Text>
                              ) : (
                                (journal.transactionNumber ?? journal.label ?? '–')
                              )}
                            </Table.Td>
                            <Table.Td>
                              {journal.accounts
                                ?.map((account) => account.accountNumber)
                                .join(', ') || '–'}
                            </Table.Td>
                            <Table.Td ta="right">
                              {journal.accounts
                                ?.map((account) => amount(account.debit))
                                .join(' / ') || '–'}
                            </Table.Td>
                            <Table.Td ta="right">
                              {journal.accounts
                                ?.map((account) => amount(account.credit))
                                .join(' / ') || '–'}
                            </Table.Td>
                            <Table.Td ta="right">{amount(journal.amount)}</Table.Td>
                            <Table.Td ta="right">{amount(journal.differenceAmount)}</Table.Td>
                          </Table.Tr>
                        );
                      })}
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
              {journalPageCount > 1 && (
                <Pagination
                  mt="sm"
                  total={journalPageCount}
                  value={journalPage}
                  onChange={setJournalPage}
                  aria-label={t('aging.pages')}
                />
              )}
            </Box>
          )}
          {reconciliation.adjustments && reconciliation.adjustments.length > 0 && (
            <Box>
              <Text fw={600} mb="xs">
                {t('aging.adjustments')}
              </Text>
              {reconciliation.adjustments.map((adjustment, index) => (
                <Group key={index} justify="space-between">
                  <Text size="sm">{adjustment.label ?? adjustment.reason ?? '–'}</Text>
                  <Text size="sm">{amount(adjustment.differenceAmount ?? adjustment.amount)}</Text>
                </Group>
              ))}
            </Box>
          )}
          {warningCounts.size > 0 && (
            <Box>
              <Text fw={600} mb="xs">
                {t('aging.dataIssues', { count: warnings.length })}
              </Text>
              <Stack gap="xs">
                {[...warningCounts].map(([message, count]) => (
                  <Group key={message} justify="space-between" align="flex-start" wrap="nowrap">
                    <Text size="sm">{message}</Text>
                    <Text size="sm" fw={600} style={{ whiteSpace: 'nowrap' }}>
                      {t('aging.issueCount', { count })}
                    </Text>
                  </Group>
                ))}
              </Stack>
            </Box>
          )}
        </Stack>
      </Modal>
    </Box>
  );
}

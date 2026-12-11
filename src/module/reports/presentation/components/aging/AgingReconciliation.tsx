import { useState } from 'react';
import { Box, Group, Text, ThemeIcon } from '@mantine/core';
import { IconAlertTriangle, IconCircleCheck } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import { displayDate, formatCount } from '@/module/reports/domain/reportFormat';
import type { AgingKind, AgingReport } from '@/module/reports/domain/agingReport.types';
import classes from '../../pages/AgingReportPage.module.css';

export function AgingReconciliation({
  report,
  kind,
  canViewLedger,
  money,
}: {
  report: AgingReport;
  kind: AgingKind;
  canViewLedger: boolean;
  money: (value: number) => string;
}) {
  const { t } = useTranslation('reports');
  const matched = report.reconciliation.status === 'MATCHED';
  const [journalsOpen, setJournalsOpen] = useState(false);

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
          {canViewLedger && !matched && report.reconciliation.journals.length > 0 && (
            <details
              className={classes.journals}
              onToggle={(event) => setJournalsOpen(event.currentTarget.open)}
            >
              <summary>
                {t('aging.journalCount', {
                  count: formatCount(report.reconciliation.journals.length),
                })}
              </summary>
              {journalsOpen && (
                <Box className={classes.journalList}>
                  {report.reconciliation.journals.map((journal, index) => {
                    const id = journal.journalId ?? journal.id;
                    return id ? (
                      <Text
                        key={id}
                        component={Link}
                        to={routes.journalEntries.detail.replace(':idTransaction', id)}
                        size="sm"
                      >
                        {journal.transactionNumber ??
                          journal.label ??
                          `${t('aging.journal')} ${index + 1}`}
                      </Text>
                    ) : null;
                  })}
                </Box>
              )}
            </details>
          )}
        </Box>
      </Group>
    </Box>
  );
}

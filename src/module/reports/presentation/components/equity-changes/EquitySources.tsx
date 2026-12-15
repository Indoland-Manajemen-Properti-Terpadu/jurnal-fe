import { ScrollArea, Table, Text } from '@mantine/core';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import type { EquityPeriod } from '@/module/reports/domain/equityStatement';
import styles from '../profit-loss/ProfitLossStatementTable.module.css';

export function EquitySources({
  sources,
  money,
}: {
  sources: EquityPeriod['sources'];
  money: (amount: number) => string;
}) {
  const { t } = useTranslation('reports');
  const label = (key: string) => t(`equityChanges.${key}`);
  return (
    <>
      {' '}
      {!!sources?.length && (
        <details className={styles.note}>
          <summary>
            {label('sourceJournals')} ({sources.length})
          </summary>
          <ScrollArea>
            <Table>
              <Table.Thead>
                <Table.Tr>
                  {[
                    'sourceJournal',
                    'sourceAccount',
                    'sourceType',
                    'sourceDebit',
                    'sourceCredit',
                  ].map((h) => (
                    <Table.Th key={h}>{label(h)}</Table.Th>
                  ))}
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {sources.map((s, n) => (
                  <Table.Tr key={n}>
                    <Table.Td>
                      {s.journalId ? (
                        <Text
                          component={Link}
                          to={routes.journalEntries.detail.replace(':idTransaction', s.journalId)}
                          size="sm"
                          c="primary.7"
                        >
                          #{s.journalNumber || s.journalId}
                        </Text>
                      ) : (
                        label('missingSource')
                      )}
                    </Table.Td>
                    <Table.Td>
                      {s.code} {s.account}
                    </Table.Td>
                    <Table.Td>
                      {s.classificationLabel}
                      <Text size="xs" c="dimmed">
                        {s.memo}
                      </Text>
                    </Table.Td>
                    <Table.Td>{money(s.debit)}</Table.Td>
                    <Table.Td>{money(s.credit)}</Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </ScrollArea>
        </details>
      )}
    </>
  );
}

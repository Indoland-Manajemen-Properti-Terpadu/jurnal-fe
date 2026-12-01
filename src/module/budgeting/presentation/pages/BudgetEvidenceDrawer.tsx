import {
  Alert,
  Badge,
  Button,
  Drawer,
  Group,
  Loader,
  Paper,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import type { BudgetRow } from '../../domain/budget';
import { useBudgetEvidence } from '../hooks/useBudgets';

type Props = { year: number; row: BudgetRow | null; onClose: () => void };

export function BudgetEvidenceDrawer({ year, row, onClose }: Props) {
  const { t, currentLanguage } = useTranslation('budgeting');
  const query = useBudgetEvidence(year, row?.account ?? '', row?.month ?? 0, Boolean(row));
  const locale = currentLanguage === 'id' ? 'id-ID' : 'en-US';
  const money = (value: number, precision: number) =>
    new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: 'IDR',
      minimumFractionDigits: precision,
      maximumFractionDigits: precision,
    }).format(value);
  const evidence = query.data;
  const matches = evidence && row && evidence.actual === row.actual;
  const postingMoney = (value: number) =>
    money(
      value,
      Math.min(4, Math.max(evidence?.precision ?? 2, String(value).split('.')[1]?.length ?? 0))
    );

  return (
    <Drawer
      opened={Boolean(row)}
      onClose={onClose}
      position="right"
      size="lg"
      title={t('evidenceTitle')}
      padding="lg"
    >
      <Stack gap="md">
        {row && (
          <div>
            <Title order={4} fz="lg">
              {row.accountNumber} · {row.accountName}
            </Title>
            <Text size="sm" c="dimmed">
              {new Intl.DateTimeFormat(locale, { month: 'long', timeZone: 'UTC' }).format(
                new Date(Date.UTC(year, row.month - 1, 1))
              )}{' '}
              {year}
            </Text>
          </div>
        )}
        {query.isLoading && <Loader size="sm" />}
        {query.isError && <Alert color="red">{t('evidenceLoadFailed')}</Alert>}
        {evidence && (
          <>
            {!matches && <Alert color="orange">{t('evidenceChanged')}</Alert>}
            <Text size="sm" c="dimmed">
              {t('evidenceCount', { count: evidence.count })}
            </Text>
            <Table withTableBorder withColumnBorders>
              <Table.Tbody>
                <Table.Tr>
                  <Table.Th>{t('debit')}</Table.Th>
                  <Table.Td ta="right">{postingMoney(evidence.debit)}</Table.Td>
                </Table.Tr>
                <Table.Tr>
                  <Table.Th>{t('credit')}</Table.Th>
                  <Table.Td ta="right">{postingMoney(evidence.credit)}</Table.Td>
                </Table.Tr>
                <Table.Tr>
                  <Table.Th>{t('actual')}</Table.Th>
                  <Table.Td ta="right">
                    <Text fw={700}>{money(evidence.actual, evidence.precision)}</Text>
                  </Table.Td>
                </Table.Tr>
              </Table.Tbody>
            </Table>
            <Text size="xs" c="dimmed">
              {t(evidence.normalBalance === 'debit' ? 'evidenceDebitRule' : 'evidenceCreditRule')}
            </Text>
            <Text size="xs" c="dimmed">
              {t('evidenceReversalNote')}
            </Text>
            {evidence.entries.length === 0 ? (
              <Text size="sm" c="dimmed">
                {t('evidenceEmpty')}
              </Text>
            ) : (
              <Stack gap="sm">
                {evidence.entries.map((entry) => (
                  <Paper key={entry.id} withBorder radius="md" p="sm">
                    <Stack gap="xs">
                      <Group justify="space-between" gap="xs" wrap="wrap">
                        {entry.journalId ? (
                          <Button
                            component={Link}
                            to={routes.journalEntries.detail.replace(
                              ':idTransaction',
                              entry.journalId
                            )}
                            variant="subtle"
                            size="compact-sm"
                          >
                            {entry.referenceNumber || `#${entry.transactionNumber ?? '—'}`}
                          </Button>
                        ) : (
                          <Text size="sm">{t('postingWithoutJournal')}</Text>
                        )}
                        <Group gap="xs">
                          {entry.journalStatus && (
                            <Badge
                              variant="light"
                              color={entry.journalStatus === 'ACTIVE' ? 'teal' : 'gray'}
                            >
                              {t(
                                entry.journalStatus === 'VOID'
                                  ? 'statusVoid'
                                  : entry.journalStatus === 'REVERSAL'
                                    ? 'statusReversal'
                                    : 'statusActive'
                              )}
                            </Badge>
                          )}
                          <Text size="xs" c="dimmed">
                            {new Intl.DateTimeFormat(locale, {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric',
                              timeZone: 'UTC',
                            }).format(new Date(entry.transactionDate))}
                          </Text>
                        </Group>
                      </Group>
                      <Text size="sm">{entry.description || '—'}</Text>
                      <Group gap="lg" wrap="wrap">
                        <Text size="sm">
                          {t('debit')}: {postingMoney(entry.debit)}
                        </Text>
                        <Text size="sm">
                          {t('credit')}: {postingMoney(entry.credit)}
                        </Text>
                      </Group>
                    </Stack>
                  </Paper>
                ))}
              </Stack>
            )}
            <Group>
              <Button variant="default" onClick={onClose}>
                {t('close')}
              </Button>
            </Group>
          </>
        )}
      </Stack>
    </Drawer>
  );
}

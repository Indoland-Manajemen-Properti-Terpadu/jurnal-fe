import { useMemo } from 'react';
import {
  Alert,
  Badge,
  Button,
  Divider,
  Drawer,
  Grid,
  Group,
  Loader,
  Paper,
  Progress,
  Stack,
  Table,
  Text,
  Title,
} from '@mantine/core';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import type { Budget, BudgetRow } from '../../domain/budget';
import { sumMoney } from '../../domain/budgetDraft';
import { isRevenueCategory, type BudgetAccountPeriod } from './budgetReportMath';
import { BudgetAccountChanges } from './BudgetAccountChanges';
import { useBudgetEvidenceForMonths } from '../hooks/useBudgets';

type Props = {
  budget: Budget;
  account: BudgetAccountPeriod | null;
  selectedMonths: number[];
  selectedPeriod: string;
  monthLabel: (month: number) => string;
  money: (value: number) => string;
  onClose: () => void;
};

const conditionKey = (condition: BudgetRow['condition']) => {
  if (condition === 'OUTSIDE_BUDGET') return 'unplanned';
  if (condition === 'BELOW_TARGET') return 'belowTarget';
  if (condition === 'OVER_BUDGET') return 'overBudget';
  if (condition === 'NEAR_LIMIT') return 'nearLimit';
  return 'targetReached';
};

const conditionColor = (condition: BudgetRow['condition']) => {
  if (condition === 'OUTSIDE_BUDGET' || condition === 'OVER_BUDGET') return 'red';
  if (condition === 'NEAR_LIMIT' || condition === 'BELOW_TARGET') return 'orange';
  return 'green';
};

const annualAmount = (lines: Budget['lines'], account: string) =>
  sumMoney(lines.filter((line) => line.account === account).map((line) => line.amount));

const futureMonth = (year: number, month: number) => {
  const today = new Date();
  return (
    year > today.getFullYear() || (year === today.getFullYear() && month > today.getMonth() + 1)
  );
};

export function BudgetAccountDetailDrawer({
  budget,
  account,
  selectedMonths,
  selectedPeriod,
  monthLabel,
  money,
  onClose,
}: Props) {
  const { t, currentLanguage } = useTranslation('budgeting');
  const opened = Boolean(account);
  const evidenceQueries = useBudgetEvidenceForMonths(
    budget.year,
    account?.account ?? '',
    selectedMonths,
    opened
  );
  const locale = currentLanguage === 'id' ? 'id-ID' : 'en-US';
  const dateTime = (value: string) =>
    new Intl.DateTimeFormat(locale, {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(value));

  const currentLines = budget.approvedVersion?.lines ?? budget.lines;
  const changes = useMemo(() => {
    if (!account) return [];
    const effectiveRevision = budget.approvedVersion?.revision ?? budget.revision;
    const revisions = budget.history
      .filter((entry) => entry.wasApproved !== false && entry.revision < effectiveRevision)
      .slice()
      .sort((left, right) => right.revision - left.revision);
    const before = revisions[0];
    if (!before) return [];
    const previousAmount = annualAmount(before.lines, account.account);
    const nextAmount = annualAmount(currentLines, account.account);
    if (previousAmount === nextAmount) return [];
    const approval = budget.approvalEvents
      ?.filter((event) => event.type === 'APPROVED' && event.revision === effectiveRevision)
      .slice(-1)[0];
    const revision = budget.approvalEvents?.find(
      (event) => event.type === 'REVISION' && event.revision === effectiveRevision
    );
    return [
      {
        id: `${before.revision}-${effectiveRevision}`,
        at: approval?.at || revision?.at || before.changedAt,
        actor:
          approval?.actorName || revision?.actorName || before.changedByName || before.changedBy,
        note: revision?.note || budget.note || before.note,
        previousAmount,
        nextAmount,
      },
    ];
  }, [
    account,
    budget.approvedVersion,
    budget.approvalEvents,
    budget.history,
    budget.note,
    budget.revision,
    currentLines,
  ]);

  const evidenceEntries = evidenceQueries.flatMap((query, index) =>
    (query.data?.entries ?? []).map((entry) => ({ month: selectedMonths[index], entry }))
  );
  const evidenceCount = evidenceQueries.reduce((sum, query) => sum + (query.data?.count ?? 0), 0);
  const evidenceLoading = evidenceQueries.some((query) => query.isLoading);
  const evidenceError = evidenceQueries.some((query) => query.isError);
  const revenue = account ? isRevenueCategory(account.categoryID) : false;
  const usage = account?.planned ? Math.max(0, (account.actual / account.planned) * 100) : 0;
  const today = new Date();
  const yearEnded = budget.year < today.getFullYear();
  const actualThroughMonth =
    budget.year < today.getFullYear()
      ? 12
      : budget.year === today.getFullYear()
        ? today.getMonth() + 1
        : 0;
  const annualPlanned = account ? sumMoney(account.details.map((detail) => detail.planned)) : 0;
  const annualActual = account ? sumMoney(account.details.map((detail) => detail.actual)) : 0;
  const annualVariance = yearEnded
    ? account
      ? sumMoney(account.details.map((detail) => detail.variance))
      : 0
    : null;
  const heading = account ? t('accountNumber', { number: account.accountNumber }) : '';
  const stateLabel = account ? t(conditionKey(account.condition)) : '';
  const stateColor = account ? conditionColor(account.condition) : 'gray';

  return (
    <Drawer
      opened={opened}
      onClose={onClose}
      position="right"
      size="xl"
      padding="lg"
      overlayProps={{ opacity: 0.55, blur: 1 }}
      title={
        account ? (
          <Stack gap={0}>
            <Text size="sm" c="dimmed">
              {heading}
            </Text>
            <Title order={4}>{account.accountName}</Title>
          </Stack>
        ) : null
      }
    >
      {account && (
        <Stack gap="md">
          <Paper withBorder radius="md" p="md">
            <Group justify="space-between" align="flex-start" mb="md">
              <div>
                <Text size="sm" c="dimmed">
                  {t('selectedPeriod')}
                </Text>
                <Text fw={700}>{selectedPeriod}</Text>
              </div>
              <Badge color={stateColor} variant="light">
                {stateLabel}
              </Badge>
            </Group>
            <Grid gutter="md">
              <Grid.Col span={{ base: 12, sm: 4 }}>
                <Text size="sm" c="dimmed">
                  {t('actual')}
                </Text>
                <Text fw={800} size="xl">
                  {money(account.actual)}
                </Text>
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 4 }}>
                <Text size="sm" c="dimmed">
                  {t('amount')}
                </Text>
                <Text fw={700}>{money(account.planned)}</Text>
              </Grid.Col>
              <Grid.Col span={{ base: 12, sm: 4 }}>
                <Text size="sm" c="dimmed">
                  {t('variance')}
                </Text>
                <Text fw={700} c={account.variance < 0 ? 'red.7' : 'green.7'}>
                  {account.variance > 0 ? '+' : ''}
                  {money(account.variance)}
                </Text>
              </Grid.Col>
            </Grid>
            <Divider my="md" />
            {account.planned > 0 ? (
              <>
                <Progress
                  value={Math.min(100, usage)}
                  color={usage > 100 ? 'red' : stateColor}
                  striped={usage > 100}
                  size="sm"
                  aria-label={t('usageOfBudget', { percent: Math.round(usage) })}
                />
                <Text size="xs" c="dimmed" mt="xs">
                  {t('usageOfBudget', { percent: Math.round(usage) })}
                </Text>
              </>
            ) : (
              <Text size="sm" c="dimmed">
                {t('notBudgeted')}
              </Text>
            )}
            <Text size="sm" c="dimmed" mt="sm">
              {t(revenue ? 'accountRevenueVarianceHelp' : 'accountExpenseVarianceHelp')}
            </Text>
          </Paper>

          <Paper withBorder radius="md" p={0}>
            <Stack gap={0}>
              <div style={{ padding: 16 }}>
                <Text fw={700}>{t('accountMonthlyDetail')}</Text>
                <Text size="sm" c="dimmed">
                  {t('accountMonthlyDetailHelp', { year: budget.year })}
                </Text>
              </div>
              <Table.ScrollContainer minWidth={620}>
                <Table withRowBorders>
                  <Table.Thead>
                    <Table.Tr>
                      <Table.Th>{t('month').toLocaleUpperCase()}</Table.Th>
                      <Table.Th ta="right">{t('amount').toLocaleUpperCase()}</Table.Th>
                      <Table.Th ta="right">{t('actual').toLocaleUpperCase()}</Table.Th>
                      <Table.Th ta="right">{t('varianceShort').toLocaleUpperCase()}</Table.Th>
                    </Table.Tr>
                  </Table.Thead>
                  <Table.Tbody>
                    {Array.from({ length: 12 }, (_, index) => {
                      const month = index + 1;
                      const row = account.details.find((detail) => detail.month === month);
                      const planned = row?.planned ?? 0;
                      const actual = row?.actual ?? 0;
                      const variance = row?.variance ?? planned;
                      const future = futureMonth(budget.year, month);
                      const running =
                        budget.year === today.getFullYear() && month === today.getMonth() + 1;
                      return (
                        <Table.Tr key={month}>
                          <Table.Td>
                            {monthLabel(month)}
                            {running ? ` · ${t('runningMonth')}` : ''}
                          </Table.Td>
                          <Table.Td ta="right">{money(planned)}</Table.Td>
                          <Table.Td ta="right">
                            {future ? (
                              <Text size="sm" c="dimmed">
                                {t('notStarted')}
                              </Text>
                            ) : (
                              money(actual)
                            )}
                          </Table.Td>
                          <Table.Td ta="right" c={variance < 0 ? 'red.7' : 'green.7'}>
                            {future ? '—' : `${variance > 0 ? '+' : ''}${money(variance)}`}
                          </Table.Td>
                        </Table.Tr>
                      );
                    })}
                    <Table.Tr bg="gray.0">
                      <Table.Td fw={700}>{t('annualShort')}</Table.Td>
                      <Table.Td ta="right" fw={700}>
                        {money(annualPlanned)}
                      </Table.Td>
                      <Table.Td ta="right" fw={700}>
                        {money(annualActual)}
                      </Table.Td>
                      <Table.Td ta="right" fw={700}>
                        {annualVariance === null ? '—' : money(annualVariance)}
                      </Table.Td>
                    </Table.Tr>
                  </Table.Tbody>
                </Table>
              </Table.ScrollContainer>
              <Text size="sm" c="dimmed" px="md" pb="md">
                {t('accountActualThrough', {
                  month: actualThroughMonth ? monthLabel(actualThroughMonth) : '—',
                  year: budget.year,
                })}
              </Text>
            </Stack>
          </Paper>

          <Paper withBorder radius="md" p="md">
            <Group justify="space-between" align="flex-start" mb="sm">
              <div>
                <Text fw={700}>{t('accountJournals')}</Text>
                <Text size="sm" c="dimmed">
                  {selectedPeriod}
                </Text>
              </div>
              <Badge variant="light">{t('journalCount', { count: evidenceCount })}</Badge>
            </Group>
            {evidenceLoading && <Loader size="sm" />}
            {evidenceError && <Alert color="red">{t('evidenceLoadFailed')}</Alert>}
            {!evidenceLoading && !evidenceError && evidenceEntries.length === 0 && (
              <Text size="sm" c="dimmed">
                {t('accountJournalsEmpty')}
              </Text>
            )}
            <Stack gap="sm">
              {evidenceEntries.map(({ month, entry }) => (
                <Paper key={entry.id} withBorder radius="sm" p="sm">
                  <Group justify="space-between" wrap="wrap">
                    <Group gap="xs">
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
                      <Badge variant="light">{monthLabel(month)}</Badge>
                    </Group>
                    <Text size="xs" c="dimmed">
                      {dateTime(entry.transactionDate)}
                    </Text>
                  </Group>
                  <Text size="sm" mt="xs">
                    {entry.description || '—'}
                  </Text>
                  <Group gap="lg" mt="xs">
                    <Text size="sm">
                      {t('debit')}: {money(entry.debit)}
                    </Text>
                    <Text size="sm">
                      {t('credit')}: {money(entry.credit)}
                    </Text>
                  </Group>
                </Paper>
              ))}
            </Stack>
          </Paper>

          <BudgetAccountChanges changes={changes} dateTime={dateTime} money={money} />
        </Stack>
      )}
    </Drawer>
  );
}

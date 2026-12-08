import { Fragment, useState } from 'react';
import { Badge, Box, Button, Group, Paper, Stack, Table, Text } from '@mantine/core';
import { IconCircleCheck, IconRotateClockwise } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { Budget, BudgetAccount, BudgetLine } from '../../domain/budget';
import { planTotals, sumAmounts } from '../../domain/budgetDraft';
import classes from './BudgetPendingReview.module.css';

type Props = {
  budget: Budget;
  accounts: BudgetAccount[];
  monthLabel: (month: number) => string;
  money: (amount: number) => string;
  currentLanguage: string;
  actionPending: boolean;
  onApprove: () => void;
  onReject: () => void;
};

const categoryKeys: Record<string, string> = {
  PDP: 'revenueBusiness',
  HPP: 'costOfSales',
  BOP: 'operatingExpense',
  PLN: 'otherRevenue',
  BLN: 'otherExpense',
};

export function BudgetPendingReview({
  budget,
  accounts,
  monthLabel,
  money,
  currentLanguage,
  actionPending,
  onApprove,
  onReject,
}: Props) {
  const { t } = useTranslation('budgeting');
  const [openAccount, setOpenAccount] = useState<string | null>(null);
  const accountById = new Map(accounts.map((account) => [account.id, account]));
  const groups = new Map<string, Map<string, BudgetLine[]>>();
  budget.lines.forEach((line) => {
    const category = accountById.get(line.account)?.categoryID ?? '';
    if (!groups.has(category)) groups.set(category, new Map());
    const byAccount = groups.get(category)!;
    byAccount.set(line.account, [...(byAccount.get(line.account) ?? []), line]);
  });
  const { incomeTotal, expenseTotal } = planTotals(budget.lines, accounts, budget.precision);
  const submitted = [...(budget.approvalEvents ?? [])]
    .reverse()
    .find((event) => event.type === 'SUBMITTED');
  const submittedAt = submitted?.at ? new Date(submitted.at) : null;
  const dateLabel =
    submittedAt && Number.isFinite(submittedAt.getTime())
      ? new Intl.DateTimeFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        }).format(submittedAt)
      : null;
  const currentApprover = budget.pendingApprovers[0];
  const approvalLevels = budget.approvalPlan
    .map((level) => level.name)
    .join(currentLanguage === 'id' ? ' dan ' : ' and ');

  return (
    <Paper component="section" aria-label={t('pendingReview')} withBorder radius="lg" p={0}>
      <Box className={classes.header}>
        <Group justify="space-between" align="flex-start" gap="sm">
          <Stack gap={4}>
            <Text fw={700}>{t('budgetForYear', { year: budget.year })}</Text>
            <Text size="sm" c="primary">
              {approvalLevels
                ? t('pendingBudgetLevels', { levels: approvalLevels })
                : t('pendingBudgetHelp')}
            </Text>
          </Stack>
          <Badge color="orange" variant="light" tt="none">
            {t('pendingStatus')}
          </Badge>
        </Group>
      </Box>

      <Box className={classes.submission}>
        <Group justify="space-between" align="flex-start" gap="md">
          <Stack gap={2}>
            <Text size="sm" fw={700}>
              {budget.revision > 1
                ? t('revision', { revision: budget.revision })
                : t('initialBudget')}
            </Text>
            {dateLabel && (
              <Text size="xs" c="primary">
                {t('submittedOn', { date: dateLabel })}
              </Text>
            )}
          </Stack>
          {currentApprover && (
            <Stack gap={2} className={classes.approver}>
              <Text size="xs" c="primary">
                {budget.canDecide ? t('decisionNeeded') : t('waitingFor')}
              </Text>
              <Text size="sm" fw={700}>
                {currentApprover.name}
              </Text>
              {currentApprover.assignees && (
                <Text size="xs" c="primary">
                  {currentApprover.assignees.length
                    ? currentApprover.assignees.join(', ')
                    : t('noAssignedApprover')}
                </Text>
              )}
            </Stack>
          )}
        </Group>
        {budget.note && (
          <Box className={classes.note} mt="md">
            <Text size="xs" fw={600}>
              {t('note')}
            </Text>
            <Text size="sm">{budget.note}</Text>
          </Box>
        )}
      </Box>

      <Box className={classes.previewHeader}>
        <Group justify="space-between" align="flex-start" mb="md">
          <Stack gap={2}>
            <Text fw={700}>{t('pendingReview')}</Text>
            <Text size="sm" c="primary">
              {t('pendingReviewHelp')}
            </Text>
          </Stack>
          <Text size="xs" c="primary">
            {t('gridCount', {
              count: [...groups.values()].reduce((sum, group) => sum + group.size, 0),
            })}
          </Text>
        </Group>
        <div className={classes.metrics}>
          {[
            [t('incomeYear'), incomeTotal],
            [t('expenseYear'), expenseTotal],
            [t('profitYear'), incomeTotal - expenseTotal],
          ].map(([label, amount]) => (
            <Stack key={String(label)} gap={4} className={classes.metric}>
              <Text size="xs" c="primary">
                {label}
              </Text>
              <Text size="sm" fw={700} className={classes.money}>
                {money(Number(amount))}
              </Text>
            </Stack>
          ))}
        </div>
      </Box>

      <Table.ScrollContainer minWidth={560}>
        <Table verticalSpacing="sm">
          <Table.Thead bg="gray.0">
            <Table.Tr>
              <Table.Th>{t('account')}</Table.Th>
              <Table.Th ta="right">{t('annualBudget')}</Table.Th>
              <Table.Th ta="right">{t('details')}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {[...groups].map(([category, byAccount]) => (
              <Fragment key={category}>
                <Table.Tr bg="gray.0">
                  <Table.Td fw={700}>{t(categoryKeys[category] ?? 'account')}</Table.Td>
                  <Table.Td ta="right" fw={700} className={classes.money}>
                    {money(
                      sumAmounts(
                        [...byAccount.values()].flatMap((lines) =>
                          lines.map((line) => line.amount)
                        ),
                        budget.precision
                      )
                    )}
                  </Table.Td>
                  <Table.Td />
                </Table.Tr>
                {[...byAccount].map(([accountId, lines]) => {
                  const account = accountById.get(accountId);
                  const opened = openAccount === accountId;
                  const label = account ? `${account.accountNumber}   ${account.name}` : accountId;
                  return (
                    <Fragment key={accountId}>
                      <Table.Tr>
                        <Table.Td>{label}</Table.Td>
                        <Table.Td ta="right" className={classes.money}>
                          {money(
                            sumAmounts(
                              lines.map((line) => line.amount),
                              budget.precision
                            )
                          )}
                        </Table.Td>
                        <Table.Td ta="right">
                          <Button
                            variant="subtle"
                            size="compact-sm"
                            className={classes.accountButton}
                            aria-label={t('showMonths', { account: label })}
                            aria-expanded={opened}
                            onClick={() => setOpenAccount(opened ? null : accountId)}
                          >
                            {t('viewMonthly')}
                          </Button>
                        </Table.Td>
                      </Table.Tr>
                      {opened &&
                        [...lines]
                          .sort((a, b) => a.month - b.month)
                          .map((line) => (
                            <Table.Tr key={`${accountId}:${line.month}`}>
                              <Table.Td pl="xl">{monthLabel(line.month)}</Table.Td>
                              <Table.Td ta="right" className={classes.money}>
                                {money(line.amount)}
                              </Table.Td>
                              <Table.Td />
                            </Table.Tr>
                          ))}
                    </Fragment>
                  );
                })}
              </Fragment>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>

      {budget.canDecide && (
        <Group justify="flex-end" className={classes.actions}>
          <Button
            variant="default"
            color="red"
            c="red.7"
            leftSection={<IconRotateClockwise size={16} />}
            onClick={onReject}
            disabled={actionPending}
          >
            {t('returnBudget')}
          </Button>
          <Button
            leftSection={<IconCircleCheck size={16} />}
            loading={actionPending}
            onClick={onApprove}
          >
            {t('approve')}
          </Button>
        </Group>
      )}
    </Paper>
  );
}

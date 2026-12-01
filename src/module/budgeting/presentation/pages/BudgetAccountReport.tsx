import { Fragment, useState } from 'react';
import { Badge, Button, Group, Paper, Select, Stack, Table, Text, Title } from '@mantine/core';
import { IconChevronDown, IconChevronRight, IconPlus } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { Budget, BudgetRow } from '../../domain/budget';
import { BudgetEvidenceDrawer } from './BudgetEvidenceDrawer';

type Props = {
  budget: Budget;
  months: { value: string; label: string }[];
  monthLabel: (value: number) => string;
  money: (value: number) => string;
  canEdit: boolean;
  onEdit: () => void;
  onAdd: () => void;
};

export function BudgetAccountReport({
  budget,
  months,
  monthLabel,
  money,
  canEdit,
  onEdit,
  onAdd,
}: Props) {
  const { t } = useTranslation('budgeting');
  const [month, setMonth] = useState(String(new Date().getMonth() + 1));
  const [expandedAccount, setExpandedAccount] = useState<string | null>(null);
  const [evidenceRow, setEvidenceRow] = useState<BudgetRow | null>(null);
  const groups = new Map<string, BudgetRow[]>();
  budget.rows.forEach((row) => {
    if (!groups.has(row.account)) groups.set(row.account, []);
    groups.get(row.account)!.push(row);
  });
  const accountRows = [...groups.values()];
  return (
    <>
      <Paper withBorder radius="lg" p="md">
        <Stack gap="md">
          <Group justify="space-between" align="flex-end" wrap="wrap">
            <div>
              <Title order={3} fz="xl">
                {budget.name}
              </Title>
              <Text size="sm" c="dimmed">
                {t('accountCount', { count: accountRows.length })} ·{' '}
                {t('revision', { revision: budget.revision })}
              </Text>
            </div>
            <Group gap="sm" align="flex-end" wrap="wrap">
              <Select
                label={t('month')}
                data={months}
                value={month}
                onChange={(value) => value && setMonth(value)}
                w={170}
              />
              {canEdit && (
                <>
                  <Button size="sm" variant="default" onClick={onEdit}>
                    {t('edit')}
                  </Button>
                  <Button size="sm" leftSection={<IconPlus size={16} />} onClick={onAdd}>
                    {t('addAccount')}
                  </Button>
                </>
              )}
            </Group>
          </Group>
          <Text size="sm" c="dimmed">
            {t('reportHelp')}
          </Text>
          <Table.ScrollContainer minWidth={850}>
            <Table striped highlightOnHover>
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>{t('account')}</Table.Th>
                  <Table.Th ta="right">{t('amount')}</Table.Th>
                  <Table.Th ta="right">{t('actual')}</Table.Th>
                  <Table.Th ta="right">{t('variance')}</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {accountRows.length === 0 && (
                  <Table.Tr>
                    <Table.Td colSpan={4}>{t('noRows')}</Table.Td>
                  </Table.Tr>
                )}
                {accountRows.map((rows) => {
                  const first = rows[0];
                  const selected = rows.find((row) => row.month === Number(month));
                  const expanded = expandedAccount === first.account;
                  const figures = (row: typeof first | undefined) => (
                    <>
                      <Table.Td
                        ta="right"
                        style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
                      >
                        {row ? money(row.planned) : '—'}
                      </Table.Td>
                      <Table.Td
                        ta="right"
                        style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
                      >
                        {row ? (
                          <Stack gap={0} align="flex-end">
                            <Button
                              variant="subtle"
                              size="compact-sm"
                              onClick={() => setEvidenceRow(row)}
                              aria-label={t('showEvidence', {
                                account: row.accountName,
                                month: monthLabel(row.month),
                              })}
                            >
                              {money(row.actual)}
                            </Button>
                            {row.utilizationPercent !== null && (
                              <Text size="xs" c="dimmed">
                                {t('usageOfBudget', { percent: row.utilizationPercent })}
                              </Text>
                            )}
                            {row.warning && (
                              <Badge color="orange" size="sm">
                                {t('warning')}
                              </Badge>
                            )}
                          </Stack>
                        ) : (
                          '—'
                        )}
                      </Table.Td>
                      <Table.Td
                        ta="right"
                        style={{ fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
                      >
                        {row ? money(row.variance) : '—'}
                      </Table.Td>
                    </>
                  );
                  return (
                    <Fragment key={first.account}>
                      <Table.Tr>
                        <Table.Td>
                          <Button
                            variant="subtle"
                            size="compact-sm"
                            leftSection={
                              expanded ? (
                                <IconChevronDown size={16} />
                              ) : (
                                <IconChevronRight size={16} />
                              )
                            }
                            onClick={() => setExpandedAccount(expanded ? null : first.account)}
                            aria-expanded={expanded}
                            aria-label={t('showMonths', { account: first.accountName })}
                            style={{
                              textAlign: 'left',
                              height: 'auto',
                              whiteSpace: 'normal',
                            }}
                          >
                            {first.accountNumber} · {first.accountName}
                          </Button>
                        </Table.Td>
                        {figures(selected)}
                      </Table.Tr>
                      {expanded && (
                        <Table.Tr>
                          <Table.Td colSpan={4} bg="primary.0">
                            <Table striped>
                              <Table.Thead>
                                <Table.Tr>
                                  <Table.Th>{t('month')}</Table.Th>
                                  <Table.Th ta="right">{t('amount')}</Table.Th>
                                  <Table.Th ta="right">{t('actual')}</Table.Th>
                                  <Table.Th ta="right">{t('variance')}</Table.Th>
                                </Table.Tr>
                              </Table.Thead>
                              <Table.Tbody>
                                {rows
                                  .slice()
                                  .sort((a, b) => a.month - b.month)
                                  .map((row) => (
                                    <Table.Tr key={row.month}>
                                      <Table.Td>{monthLabel(row.month)}</Table.Td>
                                      {figures(row)}
                                    </Table.Tr>
                                  ))}
                              </Table.Tbody>
                            </Table>
                          </Table.Td>
                        </Table.Tr>
                      )}
                    </Fragment>
                  );
                })}
              </Table.Tbody>
            </Table>
          </Table.ScrollContainer>
          <Text size="xs" c="dimmed">
            {t('source')}
          </Text>
        </Stack>
      </Paper>
      <BudgetEvidenceDrawer
        year={budget.year}
        row={evidenceRow}
        onClose={() => setEvidenceRow(null)}
      />
    </>
  );
}

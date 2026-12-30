import { Fragment } from 'react';
import { Button, Group, Menu, Paper, Select, Stack, Table, Text } from '@mantine/core';
import { IconChevronDown, IconDotsVertical, IconPlus } from '@tabler/icons-react';
import { NumberInput } from '@/components/NumberInput/NumberInput';
import { useTranslation } from '@/i18n';
import { amountUnits, sumAmounts } from '../../domain/budgetDraft';
import { categories, categoryKey, editorMath, parseBudgetInput } from './budgetEditorMath';
import type { BudgetEditorProps } from './BudgetEditor';
import styles from './BudgetEditor.module.css';

export function BudgetEditorGrid(props: BudgetEditorProps) {
  const { t, currentLanguage } = useTranslation('budgeting');
  const {
    year,
    lineGroups,
    approvedLines,
    approvedRevision,
    addAccount,
    hasPrevious,
    fillFromPrevious,
    fillFromActual,
    fillingActual,
    restoreApproved,
    accounts,
    changeAnnual,
    applyAccountAction,
    months,
    changeLine,
    monthLabel,
    removeAccount,
    precision,
    incomeTotal,
    expenseTotal,
  } = props;
  const { number, categoryOf, total } = editorMath(accounts, precision, currentLanguage);
  const changedCells = lineGroups.reduce(
    (count, group) =>
      count +
      group.filter((line) => {
        const approved = approvedLines.find(
          (saved) => saved.account === line.account && saved.month === line.month
        );
        return (
          approvedLines.length > 0 &&
          amountUnits(line.amount, precision) !== amountUnits(approved?.amount ?? 0, precision)
        );
      }).length,
    0
  );
  return (
    <Paper withBorder radius="lg" p={0} className={styles.gridCard}>
      <div className={styles.gridToolbar}>
        <Group gap="sm">
          <Select
            size="sm"
            aria-label={t('addAccountChoice')}
            placeholder={t('addAccountChoice')}
            leftSection={<IconPlus size={16} />}
            data={accounts
              .filter((account) => !lineGroups.some((group) => group[0].account === account.id))
              .map((account) => ({
                value: account.id,
                label: `${account.accountNumber} · ${account.name}`,
              }))}
            searchable
            clearable
            value={null}
            onChange={(value) => value && addAccount(value)}
            w={{ base: '100%', sm: 355 }}
          />
          <Menu shadow="md">
            <Menu.Target>
              <Button
                size="sm"
                px="sm"
                variant="default"
                loading={fillingActual}
                rightSection={<IconChevronDown size={14} />}
              >
                {t('quickFill')}
              </Button>
            </Menu.Target>
            <Menu.Dropdown>
              <Menu.Item onClick={fillFromActual}>
                {t('fillPreviousActual', { year: year - 1 })}
              </Menu.Item>
              {approvedLines.length > 0 ? (
                <Menu.Item onClick={restoreApproved}>
                  {t('restoreApprovedVersion', { revision: approvedRevision ?? 1 })}
                </Menu.Item>
              ) : (
                <Menu.Item onClick={() => fillFromPrevious('budget')} disabled={!hasPrevious}>
                  {t('copyLastBudget')}
                </Menu.Item>
              )}
            </Menu.Dropdown>
          </Menu>
        </Group>
        <Text size="sm" c="dimmed">
          {t('gridCount', { count: lineGroups.length })} ·{' '}
          {lineGroups.length > 0 && <>{t('changedCells', { count: changedCells })} · </>}
          {t('gridHelp')}
        </Text>
      </div>
      {lineGroups.length === 0 ? (
        <Stack align="center" justify="center" mih={220} gap={4}>
          <Text fw={700}>{t('noAccountTitle')}</Text>
          <Text size="sm" c="dimmed">
            {t('noAccountHelp')}
          </Text>
        </Stack>
      ) : (
        <div className={styles.tableScroller} role="region" aria-label={t('budgetEntryTable')}>
          <Table withColumnBorders className={styles.table}>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t('account')}</Table.Th>
                {months.map((item) => (
                  <Table.Th key={item.value}>{item.label.slice(0, 3)}</Table.Th>
                ))}
                <Table.Th>{t('annualShort')}</Table.Th>
                <Table.Th />
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {categories.map((category) => {
                const matching = lineGroups
                  .map((group, index) => ({ group, index }))
                  .filter(({ group }) => categoryOf(group) === category);
                if (!matching.length) return null;
                return (
                  <Fragment key={category}>
                    <Table.Tr className={styles.categoryRow}>
                      <Table.Td colSpan={15} fw={700} tt="uppercase" fz="xs">
                        {t(categoryKey[category])}
                      </Table.Td>
                    </Table.Tr>
                    {matching.map(({ group, index: groupIndex }) => (
                      <Table.Tr key={groupIndex}>
                        <Table.Td>
                          <Group gap="md" wrap="nowrap" className={styles.accountLabel}>
                            <Text size="sm" c="dimmed" style={{ flexShrink: 0 }}>
                              {
                                accounts.find((account) => account.id === group[0].account)
                                  ?.accountNumber
                              }
                            </Text>
                            <Text size="sm" lineClamp={1}>
                              {accounts.find((account) => account.id === group[0].account)?.name}
                            </Text>
                          </Group>
                        </Table.Td>
                        {group.map((line, monthIndex) => (
                          <Table.Td
                            key={line.month}
                            className={
                              approvedLines.length > 0 &&
                              amountUnits(line.amount, precision) !==
                                amountUnits(
                                  approvedLines.find(
                                    (saved) =>
                                      saved.account === line.account && saved.month === line.month
                                  )?.amount ?? 0,
                                  precision
                                )
                                ? styles.changedCell
                                : undefined
                            }
                          >
                            <NumberInput
                              aria-label={`${accounts.find((account) => account.id === group[0].account)?.name} ${monthLabel(line.month)}`}
                              value={line.amount}
                              min={0}
                              thousandSeparator="."
                              decimalSeparator=","
                              decimalScale={precision}
                              fixedDecimalScale
                              hideControls
                              onChange={(value) =>
                                changeLine(groupIndex * 12 + monthIndex, {
                                  amount: parseBudgetInput(value),
                                })
                              }
                            />
                          </Table.Td>
                        ))}
                        <Table.Td>
                          <NumberInput
                            aria-label={`${t('annualShort')} ${groupIndex + 1}`}
                            value={sumAmounts(
                              group.map((line) => line.amount),
                              precision
                            )}
                            min={0}
                            thousandSeparator="."
                            decimalSeparator=","
                            decimalScale={precision}
                            fixedDecimalScale
                            hideControls
                            onChange={(value) => changeAnnual(groupIndex, parseBudgetInput(value))}
                          />
                        </Table.Td>
                        <Table.Td>
                          <Menu position="bottom-end" shadow="md">
                            <Menu.Target>
                              <Button
                                variant="subtle"
                                size="compact-sm"
                                aria-label={`${t('accountActions')} ${accounts.find((account) => account.id === group[0].account)?.name}`}
                              >
                                <IconDotsVertical size={16} />
                              </Button>
                            </Menu.Target>
                            <Menu.Dropdown>
                              <Menu.Item onClick={() => applyAccountAction(groupIndex, 'spread')}>
                                {t('spreadAcrossMonths')}
                              </Menu.Item>
                              <Menu.Item
                                onClick={() => applyAccountAction(groupIndex, 'copyJanuary')}
                              >
                                {t('copyJanuary')}
                              </Menu.Item>
                              <Menu.Item
                                onClick={() => applyAccountAction(groupIndex, 'increase5')}
                              >
                                {t('increase5')}
                              </Menu.Item>
                              <Menu.Item
                                onClick={() => applyAccountAction(groupIndex, 'increase10')}
                              >
                                {t('increase10')}
                              </Menu.Item>
                              <Menu.Item
                                onClick={() => applyAccountAction(groupIndex, 'decrease5')}
                              >
                                {t('decrease5')}
                              </Menu.Item>
                              {approvedLines.length > 0 && (
                                <Menu.Item
                                  onClick={() => applyAccountAction(groupIndex, 'restore')}
                                >
                                  {t('restoreApproved')}
                                </Menu.Item>
                              )}
                              <Menu.Divider />
                              <Menu.Item color="red" onClick={() => removeAccount(groupIndex)}>
                                {t('removeAccount')}
                              </Menu.Item>
                            </Menu.Dropdown>
                          </Menu>
                        </Table.Td>
                      </Table.Tr>
                    ))}
                    <Table.Tr bg="gray.0">
                      <Table.Td fw={700}>
                        {t('total')} {t(categoryKey[category]).toLowerCase()}
                      </Table.Td>
                      {months.map((item) => (
                        <Table.Td key={item.value} ta="right" fw={700}>
                          {number(
                            total(
                              matching.map(({ group }) => group),
                              Number(item.value)
                            )
                          )}
                        </Table.Td>
                      ))}
                      <Table.Td ta="right" fw={700}>
                        {number(
                          total(
                            matching.map(({ group }) => group),
                            0
                          )
                        )}
                      </Table.Td>
                      <Table.Td />
                    </Table.Tr>
                  </Fragment>
                );
              })}
              <Table.Tr bg="primary.0">
                <Table.Td fw={700}>{t('netProfit')}</Table.Td>
                {months.map((item) => {
                  const revenue = lineGroups.filter((group) =>
                    ['PDP', 'PLN'].includes(categoryOf(group) ?? '')
                  );
                  const expense = lineGroups.filter(
                    (group) => !['PDP', 'PLN'].includes(categoryOf(group) ?? '')
                  );
                  return (
                    <Table.Td key={item.value} ta="right" fw={700}>
                      {number(
                        total(revenue, Number(item.value)) - total(expense, Number(item.value))
                      )}
                    </Table.Td>
                  );
                })}
                <Table.Td ta="right" fw={700}>
                  {number(incomeTotal - expenseTotal)}
                </Table.Td>
                <Table.Td />
              </Table.Tr>
            </Table.Tbody>
          </Table>
        </div>
      )}
    </Paper>
  );
}

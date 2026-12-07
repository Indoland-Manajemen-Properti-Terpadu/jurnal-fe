import { Fragment, useState } from 'react';
import { Button, Paper, Table, Text, Title } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { BudgetLine } from '../../domain/budget';
import { sumAmounts } from '../../domain/budgetDraft';

type Props = {
  lines: BudgetLine[];
  accounts: { value: string; label: string }[];
  monthLabel: (month: number) => string;
  money: (value: number) => string;
  precision: number;
};

export function BudgetDraftPreview({ lines, accounts, monthLabel, money, precision }: Props) {
  const { t } = useTranslation('budgeting');
  const [open, setOpen] = useState<string | null>(null);
  const groups = new Map<string, BudgetLine[]>();
  lines.forEach((line) => groups.set(line.account, [...(groups.get(line.account) ?? []), line]));
  return (
    <Paper withBorder radius="lg" p="md">
      <Title order={4}>{t('draftPreview')}</Title>
      <Text size="sm" c="dimmed">
        {t('draftPreviewHelp')}
      </Text>
      <Table.ScrollContainer minWidth={500}>
        <Table>
          <Table.Thead>
            <Table.Tr>
              <Table.Th>{t('account')}</Table.Th>
              <Table.Th ta="right">{t('annual')}</Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {[...groups].map(([account, group]) => (
              <Fragment key={account}>
                <Table.Tr key={account}>
                  <Table.Td>
                    <Button
                      variant="subtle"
                      size="compact-sm"
                      onClick={() => setOpen(open === account ? null : account)}
                      aria-expanded={open === account}
                    >
                      {accounts.find((item) => item.value === account)?.label ?? account}
                    </Button>
                  </Table.Td>
                  <Table.Td ta="right">
                    {money(
                      sumAmounts(
                        group.map((line) => line.amount),
                        precision
                      )
                    )}
                  </Table.Td>
                </Table.Tr>
                {open === account &&
                  group.map((line) => (
                    <Table.Tr key={`${account}:${line.month}`}>
                      <Table.Td>{monthLabel(line.month)}</Table.Td>
                      <Table.Td ta="right">{money(line.amount)}</Table.Td>
                    </Table.Tr>
                  ))}
              </Fragment>
            ))}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </Paper>
  );
}

import { Divider, Group, Paper, Stack, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { BudgetHistoryItem } from '../../domain/budgetHistory';

type Props = {
  changes: NonNullable<BudgetHistoryItem['changes']>;
  accountOptions: { value: string; label: string }[];
  money: (value: number) => string;
};

export function BudgetHistoryChanges({ changes, accountOptions, money }: Props) {
  const { t } = useTranslation('budgeting');
  return (
    <Paper withBorder radius="sm" mt="sm" p={0}>
      <Text size="xs" fw={600} c="primary" bg="gray.0" px="sm" py="xs">
        {t(changes.kind === 'approved' ? 'approvedChanges' : 'submittedChanges', {
          count: changes.accounts.length,
        })}
      </Text>
      <Divider />
      {changes.accounts.length === 0 ? (
        <Text size="sm" c="dimmed" px="sm" py="xs">
          {t('noAccountChanges')}
        </Text>
      ) : (
        <Stack gap={0}>
          {changes.accounts.map((change, index) => (
            <Group
              key={change.account}
              justify="space-between"
              wrap="nowrap"
              px="sm"
              py="xs"
              style={
                index < changes.accounts.length - 1
                  ? { borderBottom: '1px solid var(--mantine-color-default-border)' }
                  : undefined
              }
            >
              <Text size="sm">
                {accountOptions
                  .find((option) => option.value === change.account)
                  ?.label.split(' · ')
                  .slice(1)
                  .join(' · ') ?? change.account}
              </Text>
              <Text size="sm" fw={600} style={{ whiteSpace: 'nowrap' }}>
                {change.difference > 0 ? '+' : ''}
                {money(change.difference)}
              </Text>
            </Group>
          ))}
        </Stack>
      )}
    </Paper>
  );
}

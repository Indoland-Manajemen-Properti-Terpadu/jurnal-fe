import { Grid, Group, Paper, Stack, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';

export type BudgetAccountChange = {
  id: string;
  at: string;
  actor: string;
  note: string;
  previousAmount: number;
  nextAmount: number;
};

type Props = {
  changes: BudgetAccountChange[];
  dateTime: (value: string) => string;
  money: (value: number) => string;
};

export function BudgetAccountChanges({ changes, dateTime, money }: Props) {
  const { t } = useTranslation('budgeting');

  return (
    <Paper withBorder radius="md" p="md">
      <Text fw={700}>{t('accountChanges')}</Text>
      <Text size="sm" c="dimmed" mb="sm">
        {t('accountChangesHelp')}
      </Text>
      {changes.length === 0 ? (
        <Text size="sm" c="dimmed">
          {t('accountChangesEmpty')}
        </Text>
      ) : (
        <Stack gap="sm">
          {changes.map((change) => (
            <Paper key={change.id} withBorder radius="sm" p="sm">
              <Group justify="space-between" align="flex-start">
                <Text size="sm" fw={600}>
                  {t('initialBudget')}
                </Text>
                {change.at && (
                  <Text size="xs" c="dimmed">
                    {dateTime(change.at)}
                  </Text>
                )}
              </Group>
              <Grid mt="xs">
                <Grid.Col span={4}>
                  <Text size="xs" c="dimmed">
                    {t('before')}
                  </Text>
                  <Text>{money(change.previousAmount)}</Text>
                </Grid.Col>
                <Grid.Col span={4}>
                  <Text size="xs" c="dimmed">
                    {t('after')}
                  </Text>
                  <Text>{money(change.nextAmount)}</Text>
                </Grid.Col>
                <Grid.Col span={4}>
                  <Text size="xs" c="dimmed">
                    {t('change')}
                  </Text>
                  <Text fw={700}>
                    {change.nextAmount - change.previousAmount > 0 ? '+' : ''}
                    {money(change.nextAmount - change.previousAmount)}
                  </Text>
                </Grid.Col>
              </Grid>
              {change.actor && (
                <Text size="xs" c="dimmed" mt="xs">
                  {change.actor}
                </Text>
              )}
              {change.note && (
                <Text size="sm" mt="xs">
                  {change.note}
                </Text>
              )}
            </Paper>
          ))}
        </Stack>
      )}
    </Paper>
  );
}

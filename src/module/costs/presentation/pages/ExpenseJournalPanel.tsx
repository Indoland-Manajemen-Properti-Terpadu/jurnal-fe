import { Box, Button, Group, Stack, Text } from '@mantine/core';
import { IconCalculator } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { Expense } from '@/module/costs/domain/expense';
import { formatExpenseAmount } from '@/module/costs/presentation/format';
import { useJournalEntryDetail } from '@/module/journal-entries';
import ExpenseInfoCard from './ExpenseInfoCard';

export default function ExpenseJournalPanel({
  expense,
  onOpenJournal,
}: Readonly<{ expense: Expense; onOpenJournal: () => void }>) {
  const { t, currentLanguage } = useTranslation('costs');
  const { journalEntry, isLoading, isError } = useJournalEntryDetail(
    expense.journalTransaction ?? ''
  );
  const lines = journalEntry?.transactionDetail ?? [];
  const journalTotal = lines.reduce((sum, line) => sum + Number(line.debit ?? 0), 0);

  return (
    <ExpenseInfoCard
      title={t('detail.journalTransaction')}
      description={t('detail.journalFor', { number: expense.transactionNumber })}
      icon={IconCalculator}
      contentPadding={false}
      headerAction={
        expense.journalTransaction ? (
          <Button variant="light" size="compact-xs" onClick={onOpenJournal}>
            {t('detail.openJournal')}
          </Button>
        ) : undefined
      }
    >
      {!expense.journalTransaction ? (
        <Box p="lg">
          <Text size="sm" c="dimmed">
            {t('detail.noJournal')}
          </Text>
        </Box>
      ) : isLoading ? (
        <Box p="lg">
          <Text size="sm" c="dimmed">
            {t('detail.journalLoading')}
          </Text>
        </Box>
      ) : isError || !journalEntry ? (
        <Box p="lg">
          <Text size="sm" c="dimmed">
            {t('detail.journalUnavailable')}
          </Text>
        </Box>
      ) : lines.length > 0 ? (
        <Stack gap={0}>
          {lines.map((line, index) => {
            const debit = Number(line.debit ?? 0);
            const isDebit = debit > 0;
            const amount = isDebit ? debit : Number(line.credit ?? 0);
            return (
              <Box
                key={line.id ?? `${line.account?.id ?? 'line'}-${index}`}
                px="lg"
                py="sm"
                style={{
                  borderLeft: `3px solid var(--mantine-color-${isDebit ? 'blue' : 'orange'}-6)`,
                  borderBottom: '1px solid var(--mantine-color-default-border)',
                }}
              >
                <Text size="xs" fw={700} c={isDebit ? 'blue' : 'orange'} tt="uppercase">
                  {isDebit ? t('detail.debit') : t('detail.credit')}
                </Text>
                <Group gap="xs" wrap="wrap" my={3}>
                  <Text size="xs" c="dimmed">
                    {line.account?.accountNumber || '—'}
                  </Text>
                  <Text size="xs" fw={600}>
                    {line.account?.name || '—'}
                  </Text>
                </Group>
                <Text size="sm" fw={700} c={isDebit ? undefined : 'orange'}>
                  {formatExpenseAmount(amount, currentLanguage)}
                </Text>
              </Box>
            );
          })}
          <Group justify="space-between" gap="sm" wrap="nowrap" px="lg" py="md" bg="gray.0">
            <Text size="xs" fw={700} tt="uppercase" c="dimmed">
              {t('detail.journalTotal')}
            </Text>
            <Text size="sm" fw={700}>
              {formatExpenseAmount(journalTotal, currentLanguage)}
            </Text>
          </Group>
        </Stack>
      ) : (
        <Box p="lg">
          <Text size="sm" c="dimmed">
            {t('detail.journalLinesEmpty')}
          </Text>
        </Box>
      )}
    </ExpenseInfoCard>
  );
}

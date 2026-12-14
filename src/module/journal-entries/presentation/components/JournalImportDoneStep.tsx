import { Group, Paper, Stack, Text, ThemeIcon } from '@mantine/core';
import { IconCircleCheck } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { JournalImportResult } from '../../domain/journalImport';

interface JournalImportDoneStepProps {
  result: JournalImportResult;
}

export const JournalImportDoneStep = ({ result }: JournalImportDoneStepProps) => {
  const { t } = useTranslation('journalEntries');

  return (
    <Stack gap="lg">
      <Paper withBorder radius="lg" p="xl" bg="teal.0" role="status">
        <Group align="flex-start" gap="md" wrap="nowrap">
          <ThemeIcon size={44} radius="xl" color="teal" variant="light">
            <IconCircleCheck size={26} />
          </ThemeIcon>
          <Stack gap={4}>
            <Text fw={700} fz="lg" c="teal.9">
              {t('import.doneTitle')}
            </Text>
            <Text size="sm" c="teal.9">
              {t('import.doneCount', {
                journals: result.imported,
                lines: result.importedLines,
              })}
            </Text>
          </Stack>
        </Group>
      </Paper>
      {result.journals.length > 0 && (
        <Paper withBorder radius="lg" p="lg">
          <Stack gap="xs">
            {result.journals.map((journal) => (
              <Group key={journal.id} justify="space-between" gap="sm">
                <Text size="sm" fw={600}>
                  {journal.journalCode}
                </Text>
                <Text size="sm" fw={600} c="primary.8">
                  {t('import.systemNumber')} #{journal.transactionNumber}
                </Text>
              </Group>
            ))}
          </Stack>
        </Paper>
      )}
    </Stack>
  );
};

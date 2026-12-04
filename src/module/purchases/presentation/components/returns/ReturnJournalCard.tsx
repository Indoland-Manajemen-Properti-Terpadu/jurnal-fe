import { Alert } from '@mantine/core';
import { IconBook2 } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { JournalEntryLinesTable, useJournalEntryDetail } from '@/module/journal-entries';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';

export const ReturnJournalCard = ({ journalId }: Readonly<{ journalId: string }>) => {
  const { t } = useTranslation('purchases');
  const { journalEntry, isLoading, isError } = useJournalEntryDetail(journalId);

  return (
    <SectionCard icon={IconBook2} flush title={t('returns.detail.journalLabel')}>
      {isError ? (
        <Alert color="red" m="md">
          {t('returns.detail.journalLoadError')}
        </Alert>
      ) : (
        <JournalEntryLinesTable
          transactionDetails={journalEntry?.transactionDetail ?? []}
          isLoading={isLoading}
          withBorder={false}
        />
      )}
    </SectionCard>
  );
};

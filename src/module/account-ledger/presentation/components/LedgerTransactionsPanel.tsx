import { useState } from 'react';
import {
  ActionIcon,
  Box,
  Button,
  Center,
  Group,
  Loader,
  Stack,
  Text,
  TextInput,
  Tooltip,
} from '@mantine/core';
import { DatePickerInput } from '@mantine/dates';
import { IconCalendar, IconRefresh, IconSearch, IconBan, IconX } from '@tabler/icons-react';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';
import { ConfirmModal } from '@/components';
import { JournalEmptyState } from '@/components/EmptyState/JournalEmptyState';
import deleteModalImage from '@/assets/images/illustrations/delete-confirm.svg';
import {
  JournalEntriesTable,
  JournalDocumentExportMenu,
  accountExportSelection,
  useJournalDocumentExport,
  useVoidJournalEntries,
  useFilterTransaction,
  type JournalEntryByAccount,
} from '@/module/journal-entries';
import type { LedgerVariant } from '../../domain/ledgerVariant';

interface EntriesQuery {
  data: JournalEntryByAccount[] | undefined;
  isLoading: boolean;
  isError: boolean;
  refetch: () => unknown;
}

interface LedgerTransactionsPanelProps {
  variant: LedgerVariant;
  idAccount: string;
  entries: EntriesQuery;
  reportPeriod?: { from: string; to: string };
  selectedRecords: JournalEntryByAccount[];
  setSelectedRecords: React.Dispatch<React.SetStateAction<JournalEntryByAccount[]>>;
}

/**
 * Filter toolbar, journal rows of the account and the bulk void of the selected rows. The
 * cash/bank ledger shows its own loading and error state here; the other ledger already waits
 * for the entries before it renders the page.
 */
export const LedgerTransactionsPanel: React.FC<LedgerTransactionsPanelProps> = ({
  variant,
  idAccount,
  entries,
  reportPeriod,
  selectedRecords,
  setSelectedRecords,
}) => {
  const { t } = useTranslation('accountLedger');
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const voidMutation = useVoidJournalEntries();
  const documentExport = useJournalDocumentExport();
  const {
    searchQuery,
    setSearchQuery,
    startDate,
    endDate,
    setStartDate,
    setEndDate,
    resetSelection,
  } = useFilterTransaction();
  const [isVoidModalOpen, setIsVoidModalOpen] = useState(false);
  const count = selectedRecords.length;
  const goToCreate = () => navigate(routes.journalEntries.add);

  const handleVoidSelected = () => {
    if (!idAccount || count === 0) return;
    const ids = selectedRecords.map((record) => record.id);
    voidMutation.mutate(
      { ids, idAccount },
      {
        onSuccess: () => {
          setSelectedRecords([]);
          setIsVoidModalOpen(false);
          queryClient.invalidateQueries({ queryKey: ['transaction_by_account', idAccount] });
          queryClient.invalidateQueries({ queryKey: ['detail_account', idAccount] });
        },
      }
    );
  };

  if (variant === 'cashBank' && entries.isLoading) {
    return (
      <Center py={60}>
        <Stack align="center" gap="sm">
          <Loader size="md" color="primary.6" />
          <Text size="sm" c="dimmed">
            {t('entries.loading')}
          </Text>
        </Stack>
      </Center>
    );
  }

  if (variant === 'cashBank' && entries.isError) {
    return (
      <Center py={60}>
        <Stack align="center" gap="sm">
          <Text size="sm" c="red.6" fw={600}>
            {t('entries.loadFailed')}
          </Text>
          <Button variant="light" size="xs" onClick={() => entries.refetch()}>
            {t('entries.retry')}
          </Button>
        </Stack>
      </Center>
    );
  }

  const hasFilter = !!searchQuery || !!startDate || !!endDate;
  const exportSelection = entries.data
    ? accountExportSelection(
        entries.data,
        searchQuery,
        { from: startDate, to: endDate },
        reportPeriod
      )
    : null;

  return (
    <Box>
      <Box bg="var(--jurnal-color-table-header)" px="lg" py="sm">
        <Group justify="space-between" align="center" wrap="wrap" gap="md">
          <Group gap="sm" style={{ flex: 1, minWidth: 280 }} wrap="wrap">
            <TextInput
              placeholder={t(`entries.${variant}.searchPlaceholder`)}
              size="sm"
              radius="md"
              leftSection={<IconSearch size={16} />}
              rightSection={
                searchQuery ? (
                  <ActionIcon variant="subtle" size="xs" onClick={() => setSearchQuery('')}>
                    <IconX size={12} />
                  </ActionIcon>
                ) : null
              }
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.currentTarget.value)}
              w={{ base: '100%', sm: 280 }}
            />

            <DatePickerInput
              placeholder={t('entries.startDatePlaceholder')}
              valueFormat="DD/MM/YYYY"
              size="sm"
              radius="md"
              leftSection={<IconCalendar size={16} />}
              clearable
              value={startDate}
              onChange={setStartDate}
              w={{ base: '100%', sm: 170 }}
            />

            <Text size="sm" c="dimmed">
              {t('entries.dateRangeSeparator')}
            </Text>

            <DatePickerInput
              placeholder={t('entries.endDatePlaceholder')}
              valueFormat="DD/MM/YYYY"
              size="sm"
              radius="md"
              leftSection={<IconCalendar size={16} />}
              clearable
              minDate={startDate ?? undefined}
              value={endDate}
              onChange={setEndDate}
              w={{ base: '100%', sm: 170 }}
            />

            {hasFilter && (
              <Button
                variant="subtle"
                color="gray"
                size="sm"
                onClick={resetSelection}
                leftSection={<IconX size={14} />}
              >
                {t('entries.resetFilter')}
              </Button>
            )}

            {count > 0 && (
              <>
                <Button
                  variant="subtle"
                  color="gray"
                  size="sm"
                  onClick={() => setSelectedRecords([])}
                >
                  {t('entries.clearSelection')}
                </Button>
                <Button
                  size="sm"
                  color="red"
                  variant="light"
                  leftSection={<IconBan size={16} />}
                  onClick={() => setIsVoidModalOpen(true)}
                >
                  {t('entries.voidSelected', { count })}
                </Button>
              </>
            )}
          </Group>

          <Group gap="xs">
            <JournalDocumentExportMenu
              disabled={!exportSelection}
              loading={documentExport.isExporting}
              filtered
              size="sm"
              onExport={(format) => {
                if (!exportSelection) return;
                documentExport.exportAccount(idAccount, format, exportSelection);
              }}
            />
            <Tooltip label={t(`entries.${variant}.refreshTooltip`)}>
              <ActionIcon
                variant="default"
                size={36}
                radius="md"
                onClick={() => entries.refetch()}
                aria-label={t('entries.refreshAria')}
              >
                <IconRefresh size={18} />
              </ActionIcon>
            </Tooltip>
          </Group>
        </Group>
      </Box>

      <Box p="lg">
        <JournalEntriesTable
          selectedRecords={selectedRecords}
          setSelectedRecords={setSelectedRecords}
          data={entries.data}
          noRecordsContent={<JournalEmptyState onButtonClick={goToCreate} />}
        />
      </Box>

      <ConfirmModal
        opened={isVoidModalOpen}
        onClose={() => setIsVoidModalOpen(false)}
        onConfirm={handleVoidSelected}
        title={t('entries.voidTitle')}
        message={
          <>
            {t('entries.voidConfirmBefore')}
            <strong>{t('entries.voidConfirmStrong', { count })}</strong>
            {t('entries.voidConfirmAfter')}
          </>
        }
        helperText={t('entries.voidHelper')}
        imageSrc={deleteModalImage}
        confirmLabel={t('entries.voidConfirmLabel', { count })}
        cancelLabel={t('common.cancel')}
        confirmLoading={voidMutation.isPending}
      />
    </Box>
  );
};

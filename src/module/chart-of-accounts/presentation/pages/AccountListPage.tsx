import React, { useEffect, useMemo, useState } from 'react';
import {
  Box,
  Button,
  Group,
  Paper,
  Select,
  Stack,
  Switch,
  Tabs,
  Text,
  TextInput,
} from '@mantine/core';
import {
  IconBuildingBank,
  IconListTree,
  IconLock,
  IconNotebook,
  IconSearch,
  IconTrash,
} from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { useMyGrants } from '@/module/user-management';
import { JournalImportModal } from '@/module/journal-entries';
import { ModuleHeader } from '@/components/ModuleHeader/ModuleHeader';
import { ConfirmModal } from '@/components';
import deleteModalImage from '@/assets/images/illustrations/delete-confirm.svg';
import useAccountStore from '../hooks/useAccountStore';
import { useDeleteAccount } from '../hooks/useDeleteAccount';
import { canDeleteAccount } from '../../domain/accountRules';
import { SettingAccountModal } from './SettingAccountModal';
import TableAccounts from '../components/AccountTable';
import GeneralJournalLayout from './AccountListLayout';
import { useJournalAccounts } from '../hooks/useJournalAccounts';
import { countAccountStats } from '../../domain/accountStats';
import { collectCategoryNames, type AccountFilter } from '../../domain/accountTree';
import { AccountStatsCards } from '../components/AccountStatsCards';
import { AccountListHeaderActions } from '../components/AccountListHeaderActions';
import { ImportAccountWizardModal } from '../components/settings/ImportAccountWizardModal';

const GeneralJournalPage: React.FC = () => {
  const { t } = useTranslation('chartOfAccounts');
  const [showArchived, setShowArchived] = useState<boolean>(false);
  const [activeTab, setActiveTab] = useState<string>('all');
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [importOpened, setImportOpened] = useState(false);
  const [journalImportOpened, setJournalImportOpened] = useState(false);
  const { can, isReady } = useMyGrants();

  const { accounts, isError, isLoading, refetch } = useJournalAccounts(showArchived);
  const journalAccounts = useMemo(() => (Array.isArray(accounts) ? accounts : []), [accounts]);

  const categoryAccounts = useMemo(() => collectCategoryNames(journalAccounts), [journalAccounts]);

  const { selectedRecords, setSelectedRecords } = useAccountStore();
  const { mutate: deleteAccount, isPending: isDeleting } = useDeleteAccount();

  // Modals state
  const [modals, setModals] = useState({
    settingAccount: false,
    deleteConfirmation: false,
  });

  const openModal = (modalName: keyof typeof modals) => {
    setModals((prev) => ({ ...prev, [modalName]: true }));
  };

  const closeModal = (modalName: keyof typeof modals) => {
    setModals((prev) => ({ ...prev, [modalName]: false }));
  };

  // The selection store is global, so a selection must not leak into the next visit.
  useEffect(() => () => setSelectedRecords([]), [setSelectedRecords]);

  const stats = useMemo(() => countAccountStats(journalAccounts), [journalAccounts]);

  const filter = useMemo<AccountFilter>(
    () => ({ tab: activeTab, category: selectedCategory, search: searchQuery }),
    [activeTab, selectedCategory, searchQuery]
  );

  const resetFilters = () => {
    setActiveTab('all');
    setSelectedCategory(null);
    setSearchQuery('');
  };

  const handleDeleteAccount = () => {
    if (selectedRecords.length === 0 || !selectedRecords.every(canDeleteAccount)) return;
    const ids = {
      accountIds: selectedRecords.map((item) => item.id),
    };
    deleteAccount(ids, {
      onSuccess: () => {
        closeModal('deleteConfirmation');
      },
    });
  };

  return (
    <GeneralJournalLayout>
      <Box p={{ base: 'md', sm: 'xl' }}>
        <Stack gap="lg">
          {/* Module Header - Consistent with Kontak & Produk */}
          <ModuleHeader
            icon={IconNotebook}
            title={t('list.title')}
            description={t('list.description')}
            actions={
              <AccountListHeaderActions
                isLoading={isLoading}
                onRefresh={() => refetch()}
                onOpenSettings={() => openModal('settingAccount')}
                onOpenImport={() => setImportOpened(true)}
                onOpenJournalImport={() => setJournalImportOpened(true)}
                canImport={isReady && can('JP-GL', 'create')}
              />
            }
          />

          <AccountStatsCards stats={stats} />

          {/* Main Content Card with Pill Tabs, Search, Filters, and Table */}
          <Paper withBorder radius="lg" p={0} bg="white" style={{ overflow: 'hidden' }}>
            <Tabs
              value={activeTab}
              onChange={(val) => {
                setActiveTab(val || 'all');
              }}
              color="primary"
              variant="pills"
              radius="md"
            >
              <Tabs.List px="lg" py="sm">
                <Tabs.Tab value="all" leftSection={<IconListTree size={16} />}>
                  {t('list.tabs.all', { count: stats.total })}
                </Tabs.Tab>
                <Tabs.Tab value="kas_bank" leftSection={<IconBuildingBank size={16} />}>
                  {t('list.tabs.cashBank', { count: stats.bankCash })}
                </Tabs.Tab>
                <Tabs.Tab value="locked" leftSection={<IconLock size={16} />}>
                  {t('list.tabs.locked', { count: stats.locked })}
                </Tabs.Tab>
              </Tabs.List>

              <Box bg="var(--jurnal-color-table-header)" px="lg" py="sm">
                <Group justify="space-between" wrap="wrap" gap="md">
                  <Group gap="sm" wrap="wrap" style={{ flex: 1, minWidth: 280 }}>
                    <TextInput
                      placeholder={t('list.searchPlaceholder')}
                      leftSection={<IconSearch size={16} />}
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.currentTarget.value)}
                      w={{ base: '100%', sm: 280 }}
                      radius="md"
                      size="sm"
                    />

                    <Select
                      placeholder={t('list.categoryPlaceholder')}
                      data={categoryAccounts}
                      value={selectedCategory}
                      onChange={setSelectedCategory}
                      clearable={!!selectedCategory}
                      w={{ base: '100%', sm: 220 }}
                      radius="md"
                      size="sm"
                      comboboxProps={{ width: 280, position: 'bottom-start' }}
                    />

                    <Switch
                      checked={showArchived}
                      onChange={(e) => setShowArchived(e.currentTarget.checked)}
                      label={t('list.showArchived')}
                      color="primary"
                      size="sm"
                    />
                  </Group>

                  <Group gap="xs">
                    {selectedRecords.length > 0 && (
                      <>
                        <Text size="sm" c="dimmed">
                          {t('list.selectedCount', { count: selectedRecords.length })}
                        </Text>
                        <Button
                          variant="subtle"
                          color="gray"
                          size="sm"
                          radius="md"
                          onClick={() => setSelectedRecords([])}
                        >
                          {t('list.clearSelection')}
                        </Button>
                        <Button
                          color="red"
                          variant="light"
                          size="sm"
                          radius="md"
                          leftSection={<IconTrash size={16} />}
                          disabled={
                            selectedRecords.length === 0 || !selectedRecords.every(canDeleteAccount)
                          }
                          onClick={() => openModal('deleteConfirmation')}
                        >
                          {t('list.deleteSelected', { count: selectedRecords.length })}
                        </Button>
                      </>
                    )}
                  </Group>
                </Group>
              </Box>

              <Box p="lg">
                <TableAccounts
                  accounts={journalAccounts}
                  filter={filter}
                  error={isError}
                  loading={isLoading}
                  onRetry={() => refetch()}
                  onResetFilters={resetFilters}
                />
              </Box>
            </Tabs>
          </Paper>
        </Stack>
      </Box>

      {/* Modals Configuration */}
      <SettingAccountModal
        opened={modals.settingAccount}
        onClose={() => closeModal('settingAccount')}
        totalAccounts={stats.total}
      />
      <ImportAccountWizardModal opened={importOpened} onClose={() => setImportOpened(false)} />
      {journalImportOpened && (
        <JournalImportModal
          opened={journalImportOpened}
          onClose={() => setJournalImportOpened(false)}
        />
      )}
      <ConfirmModal
        opened={modals.deleteConfirmation}
        onClose={() => closeModal('deleteConfirmation')}
        onConfirm={handleDeleteAccount}
        title={t('list.deleteModal.title')}
        message={
          <>
            {t('list.deleteModal.messagePrefix')}
            <strong>{selectedRecords.length}</strong>
            {t('list.deleteModal.messageSuffix')}
          </>
        }
        helperText={t('list.deleteModal.helper')}
        imageSrc={deleteModalImage}
        confirmLabel={t('list.deleteModal.confirm')}
        cancelLabel={t('list.deleteModal.cancel')}
        confirmLoading={isDeleting}
      />
    </GeneralJournalLayout>
  );
};

export default GeneralJournalPage;

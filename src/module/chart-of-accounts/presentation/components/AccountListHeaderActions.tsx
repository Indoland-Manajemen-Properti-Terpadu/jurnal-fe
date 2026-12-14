import React from 'react';
import { ActionIcon, Button, Group, Menu, Tooltip } from '@mantine/core';
import {
  IconChevronDown,
  IconDotsVertical,
  IconFileSpreadsheet,
  IconPlus,
  IconRefresh,
  IconSettings,
  IconUpload,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { routes } from '@/router/routes';
import { useTranslation } from '@/i18n';

interface AccountListHeaderActionsProps {
  isLoading: boolean;
  onRefresh: () => void;
  onOpenSettings: () => void;
  onOpenImport?: () => void;
  onOpenJournalImport?: () => void;
  canImport?: boolean;
}

/**
 * Refresh, configuration and creation actions for the account list header.
 */
export const AccountListHeaderActions: React.FC<AccountListHeaderActionsProps> = ({
  isLoading,
  onRefresh,
  onOpenSettings,
  onOpenImport,
  onOpenJournalImport,
  canImport = false,
}) => {
  const navigate = useNavigate();
  const { t } = useTranslation('chartOfAccounts');

  return (
    <Group gap="xs" wrap="wrap">
      <Tooltip label={t('list.refreshTooltip')} withArrow position="top">
        <ActionIcon
          variant="default"
          size="lg"
          radius="md"
          onClick={onRefresh}
          loading={isLoading}
          aria-label={t('list.refreshAria')}
        >
          <IconRefresh size={18} />
        </ActionIcon>
      </Tooltip>

      {canImport && onOpenImport && (
        <Button
          variant="default"
          size="md"
          radius="md"
          leftSection={<IconUpload size={16} />}
          onClick={onOpenImport}
        >
          {t('list.importExcel')}
        </Button>
      )}

      <Menu width={240} position="bottom-end" shadow="md" radius="md" withinPortal>
        <Menu.Target>
          <Button
            variant="default"
            size="md"
            radius="md"
            rightSection={<IconChevronDown size={14} />}
            leftSection={<IconDotsVertical size={16} />}
          >
            {t('list.moreActions')}
          </Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Label>{t('list.menuLedgerConfig')}</Menu.Label>
          <Menu.Item leftSection={<IconSettings size={16} />} onClick={onOpenSettings}>
            {t('list.standardAccounts')}
          </Menu.Item>
          {canImport && onOpenJournalImport && (
            <>
              <Menu.Divider />
              <Menu.Item
                leftSection={<IconFileSpreadsheet size={16} />}
                onClick={onOpenJournalImport}
              >
                {t('list.importJournalTransactions')}
              </Menu.Item>
            </>
          )}
        </Menu.Dropdown>
      </Menu>

      <Menu width={220} position="bottom-end" shadow="md" radius="md" withinPortal>
        <Menu.Target>
          <Button
            color="primary"
            size="md"
            radius="md"
            leftSection={<IconPlus size={18} />}
            rightSection={<IconChevronDown size={14} />}
          >
            {t('list.add')}
          </Button>
        </Menu.Target>
        <Menu.Dropdown>
          <Menu.Item onClick={() => navigate(routes.chartOfAccounts.add)}>
            {t('list.addAccount')}
          </Menu.Item>
          <Menu.Item onClick={() => navigate(routes.journalEntries.add)}>
            {t('list.addTransaction')}
          </Menu.Item>
        </Menu.Dropdown>
      </Menu>
    </Group>
  );
};

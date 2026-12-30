import React, { useState } from 'react';
import { Badge, Button, Group, Paper, Text, ThemeIcon } from '@mantine/core';
import {
  IconCategory,
  IconCoins,
  IconDownload,
  IconFileSpreadsheet,
  IconHash,
  IconScale,
  IconTag,
} from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { ModalFrame } from '@/components/Modals/ModalFrame';
import { useAccountSettings } from '../../hooks/useAccountSettings';
import { SettingDoneView } from './SettingDoneView';
import { SettingHero } from './SettingHero';
import { SettingModalHeader } from './SettingModalHeader';
import { ACCOUNT_DIALOG } from './accountDialog';
import classes from './SettingModals.module.css';

interface ExportAccountModalProps {
  opened: boolean;
  onClose: () => void;
  totalAccounts?: number;
}

const CONTENTS = [
  { key: 'colCode', icon: IconHash },
  { key: 'colName', icon: IconTag },
  { key: 'colCategory', icon: IconCategory },
  { key: 'colSide', icon: IconScale },
  { key: 'colBalance', icon: IconCoins },
] as const;

export const ExportAccountModal: React.FC<ExportAccountModalProps> = ({
  opened,
  onClose,
  totalAccounts = 0,
}) => {
  const { t } = useTranslation('chartOfAccounts');
  const { exportAccounts, isExporting } = useAccountSettings();
  const [done, setDone] = useState(false);

  const handleClose = () => {
    setDone(false);
    onClose();
  };

  return (
    <ModalFrame
      opened={opened}
      onClose={handleClose}
      {...ACCOUNT_DIALOG}
      title={
        <SettingModalHeader
          tone="export"
          icon={IconDownload}
          title={t('settings.export.title')}
          subtitle={t('settings.export.subtitle')}
        />
      }
      footer={
        done ? undefined : (
          <>
            <Button variant="default" radius="md" onClick={handleClose} disabled={isExporting}>
              {t('settings.export.close')}
            </Button>
            <Button
              color="teal"
              radius="md"
              leftSection={<IconDownload size={16} />}
              onClick={() => exportAccounts(undefined, { onSuccess: () => setDone(true) })}
              loading={isExporting}
            >
              {t('settings.export.download')}
            </Button>
          </>
        )
      }
    >
      {done ? (
        <SettingDoneView
          title={t('settings.export.doneTitle')}
          description={t('settings.export.doneBody')}
          closeLabel={t('settings.export.doneClose')}
          onClose={handleClose}
        />
      ) : (
        <div className={classes.split}>
          <SettingHero tone="export" height="100%" />
          <div className={classes.details}>
            <Paper withBorder radius="lg" p={0} bg="white" className={classes.panel}>
              <Group justify="space-between" wrap="nowrap" className={classes.panelHead}>
                <Group gap="sm" wrap="nowrap">
                  <ThemeIcon size={40} radius="md" color="teal" variant="light">
                    <IconFileSpreadsheet size={22} />
                  </ThemeIcon>
                  <div>
                    <Text fw={700} fz="sm" c="dark.9">
                      {t('settings.export.format')}
                    </Text>
                    <Text fz="xs" c="dimmed">
                      {t('settings.export.contentsTitle')}
                    </Text>
                  </div>
                </Group>
                {totalAccounts > 0 && (
                  <Badge color="teal" variant="light" size="lg" tt="none">
                    {t('settings.export.count', { count: totalAccounts })}
                  </Badge>
                )}
              </Group>
              {CONTENTS.map(({ key, icon: ContentIcon }) => (
                <div key={key} className={classes.panelRow}>
                  <ThemeIcon size={32} radius="md" color="gray" variant="light">
                    <ContentIcon size={17} />
                  </ThemeIcon>
                  <div>
                    <Text fw={600} fz="sm" c="dark.9">
                      {t(`settings.export.${key}`)}
                    </Text>
                    <Text fz="xs" c="dimmed">
                      {t(`settings.export.${key}Desc`)}
                    </Text>
                  </div>
                </div>
              ))}
            </Paper>
            <Text fz="xs" c="dimmed">
              {t('settings.export.info')}
            </Text>
          </div>
        </div>
      )}
    </ModalFrame>
  );
};

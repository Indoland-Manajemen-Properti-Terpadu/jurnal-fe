import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Alert, Button, Checkbox, Paper, Text, ThemeIcon } from '@mantine/core';
import {
  IconAlertTriangle,
  IconListDetails,
  IconRotateClockwise,
  IconScale,
  IconTrash,
} from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { ModalFrame } from '@/components/Modals/ModalFrame';
import { getAccountResetStatus } from '@/module/chart-of-accounts/infrastructure/accountSettingApi';
import { useAccountSettings } from '../../hooks/useAccountSettings';
import { SettingDoneView } from './SettingDoneView';
import { SettingHero } from './SettingHero';
import { SettingModalHeader } from './SettingModalHeader';
import { ACCOUNT_DIALOG } from './accountDialog';
import classes from './SettingModals.module.css';

interface RestoreAccountModalProps {
  opened: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const IMPACTS = [
  { key: 'impact1', icon: IconListDetails },
  { key: 'impact2', icon: IconTrash },
  { key: 'impact3', icon: IconScale },
] as const;

export const RestoreAccountModal: React.FC<RestoreAccountModalProps> = ({
  opened,
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation('chartOfAccounts');
  const { resetAccounts, isResetting } = useAccountSettings();
  const [confirmed, setConfirmed] = useState(false);
  const [done, setDone] = useState(false);
  const resetStatus = useQuery({
    queryKey: ['accounts', 'resetStatus'],
    queryFn: getAccountResetStatus,
    enabled: opened,
    staleTime: 0,
    refetchOnMount: 'always',
    retry: false,
  });
  const canReset =
    resetStatus.data?.canReset === true && !resetStatus.isFetching && !resetStatus.isError;

  const handleReset = async () => {
    if (!confirmed || !canReset) return;
    try {
      await resetAccounts();
      setConfirmed(false);
      setDone(true);
      onSuccess?.();
    } catch {
      // Error handled in hook notification
    }
  };

  const handleClose = () => {
    setConfirmed(false);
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
          tone="restore"
          icon={IconRotateClockwise}
          title={t('settings.restore.title')}
          subtitle={t('settings.restore.subtitle')}
        />
      }
      footer={
        done ? undefined : (
          <>
            <Button variant="default" radius="md" onClick={handleClose} disabled={isResetting}>
              {t('settings.restore.cancel')}
            </Button>
            <Button
              color="red"
              radius="md"
              leftSection={<IconRotateClockwise size={16} />}
              onClick={handleReset}
              disabled={!confirmed || !canReset}
              loading={isResetting}
            >
              {t('settings.restore.reset')}
            </Button>
          </>
        )
      }
    >
      {done ? (
        <SettingDoneView
          title={t('settings.restore.doneTitle')}
          description={t('settings.restore.doneBody')}
          closeLabel={t('settings.restore.doneClose')}
          onClose={handleClose}
        />
      ) : (
        <div className={classes.split}>
          <SettingHero tone="restore" height="100%" />
          <div className={classes.details}>
            <Alert
              icon={<IconAlertTriangle size={18} />}
              color="red"
              variant="light"
              radius="md"
              title={t('settings.restore.warnTitle')}
            >
              {t('settings.restore.warnBody')}
            </Alert>

            {resetStatus.isFetching && (
              <Alert color="blue" variant="light" radius="md">
                {t('settings.restore.checkingJournals')}
              </Alert>
            )}
            {resetStatus.isError && (
              <Alert color="orange" variant="light" radius="md">
                {t('settings.restore.journalCheckFailed')}
                <Button variant="subtle" size="xs" onClick={() => resetStatus.refetch()}>
                  {t('settings.restore.retryCheck')}
                </Button>
              </Alert>
            )}
            {resetStatus.data?.canReset === false && (
              <Alert color="orange" variant="light" radius="md">
                {resetStatus.data.reason || t('settings.restore.journalsExist')}
              </Alert>
            )}

            <Paper withBorder radius="lg" p={0} bg="white" className={classes.panel}>
              <Text fw={700} fz="sm" c="dark.9" className={classes.panelHead}>
                {t('settings.restore.impactTitle')}
              </Text>
              {IMPACTS.map(({ key, icon: ImpactIcon }) => (
                <div key={key} className={classes.panelRow}>
                  <ThemeIcon size={32} radius="md" color="gray" variant="light">
                    <ImpactIcon size={17} />
                  </ThemeIcon>
                  <Text fz="sm" c="dark.7" lh={1.5}>
                    {t(`settings.restore.${key}`)}
                  </Text>
                </div>
              ))}
            </Paper>

            <Checkbox
              checked={confirmed}
              onChange={(event) => setConfirmed(event.currentTarget.checked)}
              label={t('settings.restore.confirm')}
              color="red"
            />
          </div>
        </div>
      )}
    </ModalFrame>
  );
};

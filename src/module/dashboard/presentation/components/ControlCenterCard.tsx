import { Box, Button, Grid, Stack, Text, UnstyledButton } from '@mantine/core';
import {
  IconBuildingBank,
  IconClockExclamation,
  IconChevronRight,
  IconCoin,
  IconFileInvoice,
  IconShieldCheck,
  IconWallet,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { routes } from '@/router/routes';
import { useTranslation } from '@/i18n';
import classes from './dashboard.module.css';

type ControlCenterCardProps = {
  pendingCount: number;
  pendingLoading: boolean;
  pendingError: boolean;
  draftError: boolean;
  draftCount: number;
  draftLoading: boolean;
  overdueCount: number;
  onOverdue: () => void;
  onDrafts: () => void;
};

export function ControlCenterCard({
  pendingCount,
  pendingLoading,
  pendingError,
  draftError,
  draftCount,
  draftLoading,
  overdueCount,
  onOverdue,
  onDrafts,
}: Readonly<ControlCenterCardProps>) {
  const navigate = useNavigate();
  const { t, currentLanguage } = useTranslation('dashboard');

  return (
    <Grid.Col span={{ base: 12, md: 4 }}>
      <Box className={classes.workPanel} h="100%">
        <Text component="h2" fw={700} size="md">
          {t('controlTitle')}
        </Text>
        <Stack gap={0}>
          {[
            {
              icon: IconClockExclamation,
              label: t('kpiOverdueLabel'),
              value: overdueCount,
              loading: draftLoading,
              error: draftError,
              onClick: onOverdue,
            },
            {
              icon: IconShieldCheck,
              label: t('ctrlPendingChanges'),
              value: pendingCount,
              loading: pendingLoading,
              error: pendingError,
              onClick: () => navigate(routes.pendingChanges.main),
            },
            {
              icon: IconFileInvoice,
              label: t('ctrlDraftInvoices'),
              value: draftCount,
              loading: draftLoading,
              error: draftError,
              onClick: onDrafts,
            },
          ].map((row) => (
            <UnstyledButton
              key={row.label}
              className={classes.workRow}
              onClick={row.onClick}
              disabled={row.loading || row.error}
            >
              <row.icon size={18} stroke={1.6} className={classes.metricIcon} />
              <Text size="sm" fw={500} flex={1}>
                {row.label}
              </Text>
              <Text component="span" size="sm" fw={600} className={classes.numeric} c="dark.8">
                {row.error
                  ? '—'
                  : row.loading
                    ? '…'
                    : row.value.toLocaleString(currentLanguage === 'id' ? 'id-ID' : 'en-US')}
              </Text>
              <IconChevronRight size={16} />
            </UnstyledButton>
          ))}
        </Stack>
        <Text size="sm" fw={700} mt="lg" mb="sm">
          {t('quickActionsLabel')}
        </Text>
        <Box className={classes.workActions}>
          {[
            {
              label: t('btnSalesInvoice'),
              icon: IconFileInvoice,
              onClick: () => navigate(routes.sales.add),
            },
            {
              label: t('qaReceiveMoney'),
              icon: IconCoin,

              onClick: () => navigate(routes.bankCash.addReceive),
            },
            {
              label: t('qaSendMoney'),
              icon: IconWallet,

              onClick: () => navigate(routes.bankCash.addSent),
            },
            {
              label: t('qaTransferCash'),
              icon: IconBuildingBank,

              onClick: () => navigate(routes.bankCash.addTransfer),
            },
          ].map((action) => (
            <Button
              key={action.label}
              variant="default"
              className={classes.workAction}
              size="xs"
              justify="flex-start"
              leftSection={<action.icon size={16} />}
              onClick={action.onClick}
            >
              {action.label}
            </Button>
          ))}
        </Box>
      </Box>
    </Grid.Col>
  );
}

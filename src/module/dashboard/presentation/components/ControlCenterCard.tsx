import { Box, Stack, Text, UnstyledButton } from '@mantine/core';
import {
  IconArrowsExchange,
  IconBuildingWarehouse,
  IconChevronRight,
  IconCoins,
  IconFileInvoice,
  IconFilePencil,
  IconReceipt,
  IconShieldCheck,
  IconShoppingCart,
  IconTool,
  type TablerIcon,
} from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { WorkItem, WorkKey } from '@/module/dashboard/domain/workItems';
import classes from './dashboard.module.css';
import { formatCount } from './dashboardFormat';
import { EmptyHint } from './EmptyHint';

const ICONS: Record<WorkKey | 'drafts', TablerIcon> = {
  sales: IconFileInvoice,
  drafts: IconFilePencil,
  purchases: IconShoppingCart,
  expenses: IconReceipt,
  inventory: IconBuildingWarehouse,
  pettyCash: IconCoins,
  assets: IconTool,
  budget: IconArrowsExchange,
  pendingChanges: IconShieldCheck,
};

export type WorkRow = Omit<WorkItem, 'key'> & { key: WorkKey | 'drafts' };

/** Work waiting for this user, one row per module. */
export function ControlCenterCard({
  items,
  loading,
  error,
  onOpen,
}: Readonly<{
  items: WorkRow[];
  loading: boolean;
  error: boolean;
  onOpen: (path: string) => void;
}>) {
  const { t, currentLanguage } = useTranslation('dashboard');
  const content = () => {
    if (loading) {
      return (
        <Text size="sm" c="dimmed">
          {t('workLoading')}
        </Text>
      );
    }
    if (error) {
      return (
        <Text size="sm" c="dimmed">
          {t('dataErrorDescription')}
        </Text>
      );
    }
    if (items.length === 0) return <EmptyHint text={t('workEmpty')} />;
    return items.map((item) => {
      const Icon = ICONS[item.key];
      return (
        <UnstyledButton
          key={item.key}
          className={`${classes.listRow} ${classes.workRow}`}
          onClick={() => onOpen(item.path)}
        >
          <Icon size={18} stroke={1.6} className={classes.metricIcon} />
          <Text size="sm" fw={500} flex={1}>
            {t(`work.${item.key}`)}
          </Text>
          <Text component="span" size="sm" fw={600} className={classes.numeric} c="dark.8">
            {formatCount(item.count, currentLanguage)}
          </Text>
          <IconChevronRight size={16} />
        </UnstyledButton>
      );
    });
  };
  return (
    <Box className={classes.workPanel} h="100%">
      <Text component="h2" fw={700} size="md" mb="xs">
        {t('controlTitle')}
      </Text>
      <Stack gap={0} flex={1}>
        {content()}
      </Stack>
    </Box>
  );
}

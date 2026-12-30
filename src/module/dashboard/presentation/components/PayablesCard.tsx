import {
  Box,
  Group,
  Progress,
  SimpleGrid,
  Skeleton,
  Stack,
  Text,
  UnstyledButton,
} from '@mantine/core';
import { IconChevronRight, IconClock } from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { ringShares, shareLabel } from '@/module/dashboard/domain/dashboardTotals';
import type { PartyBalance, PayablesOverview } from '@/module/dashboard/domain/partyBalances';
import { routes } from '@/router/routes';
import { CardHeader } from './CardHeader';
import { CardLink } from './CardLink';
import { EmptyHint } from './EmptyHint';
import { GlassCard } from './GlassCard';
import classes from './dashboard.module.css';
import styles from './Details.module.css';
import { formatCompact, formatCount, formatIDR } from './dashboardFormat';
import { tones } from './dashboardTones';

/** What is owed, split by urgency: one bar with its legend. */
function DueSplit({ data }: Readonly<{ data: PayablesOverview }>) {
  const { t, currentLanguage } = useTranslation('dashboard');
  const parts = [
    { label: t('payablesOverdue'), ...data.overdue, color: tones.danger },
    ...(data.dueSoon
      ? [{ label: t('payablesDueSoon'), ...data.dueSoon, color: tones.warning }]
      : []),
    {
      label: t(data.dueSoon ? 'payablesLater' : 'payablesNotDue'),
      ...data.later,
      color: tones.neutral,
    },
  ];
  const widths = ringShares(
    parts.map((part) => part.amount),
    2
  );
  return (
    <Stack gap="sm">
      <Progress.Root size={10} radius="sm">
        {parts.map((part, index) => (
          <Progress.Section
            key={part.label}
            value={widths[index]}
            color={part.color}
            aria-label={part.label}
            aria-valuetext={shareLabel(part.amount, data.total.amount)}
          />
        ))}
      </Progress.Root>
      <SimpleGrid cols={parts.length} spacing="xs">
        {parts.map((part) => (
          <Box key={part.label} miw={0}>
            <Group gap={6} wrap="nowrap" align="baseline">
              <Box w={10} h={10} bg={part.color} style={{ borderRadius: 3, flexShrink: 0 }} />
              <Text size="xs" c="dimmed">
                {part.label}
              </Text>
            </Group>
            <Text fw={600} className={classes.chartAmount}>
              {formatIDR(part.amount)}
            </Text>
            <Text
              size="sm"
              fw={600}
              className={classes.compactAmount}
              title={formatIDR(part.amount)}
            >
              {formatCompact(part.amount, currentLanguage)}
            </Text>
            {part.count !== undefined && (
              <Text size="xs" c="dimmed">
                {formatCount(part.count, currentLanguage)} {t('billUnit')}
              </Text>
            )}
          </Box>
        ))}
      </SimpleGrid>
    </Stack>
  );
}

/** One vendor in the row layout of the cash account list. */
function VendorRow({
  vendor,
  total,
  onOpen,
}: Readonly<{ vendor: PartyBalance; total: number; onOpen: () => void }>) {
  const { t, currentLanguage } = useTranslation('dashboard');
  return (
    <UnstyledButton className={`${classes.listRow} ${styles.account}`} onClick={onOpen}>
      <Box miw={0}>
        <Text size="sm" fw={600} truncate title={vendor.name}>
          {vendor.name}
        </Text>
        <Group gap={6}>
          <Text size="xs" c="dimmed">
            {formatCount(vendor.count, currentLanguage)} {t('billUnit')}
          </Text>
          {vendor.overdueDays > 0 && (
            <Group gap={4} wrap="nowrap" className={styles.late}>
              <IconClock size={13} />
              <Text size="xs" c="dimmed">
                {t('overdueDays', { count: formatCount(vendor.overdueDays, currentLanguage) })}
              </Text>
            </Group>
          )}
        </Group>
      </Box>
      <Box ta="right">
        <Text className={classes.numeric} size="sm" fw={700}>
          {formatIDR(vendor.total)}
        </Text>
        <Text size="xs" c="dimmed">
          {t('shareOfTotal', { share: shareLabel(vendor.total, total) })}
        </Text>
      </Box>
      <IconChevronRight size={15} />
    </UnstyledButton>
  );
}

export function PayablesCard({
  data,
  loading,
}: Readonly<{ data?: PayablesOverview; loading: boolean }>) {
  const navigate = useNavigate();
  const { t, currentLanguage } = useTranslation('dashboard');
  const open = () => navigate(routes.purchases.payables);
  return (
    <GlassCard h="100%">
      <CardHeader
        title={t('payablesTitle')}
        subtitle={t('payablesSubtitle')}
        right={<CardLink label={t('btnViewPayables')} onClick={open} />}
      />
      {loading && <Skeleton h={240} radius="md" />}
      {!loading && !data && (
        <Text size="sm" c="dimmed">
          {t('dataErrorDescription')}
        </Text>
      )}
      {!loading && data && data.total.count === 0 && <EmptyHint text={t('payablesEmpty')} />}
      {!loading && data && data.total.count > 0 && (
        <Stack gap="md">
          <Box>
            <Text size="xs" c="dimmed">
              {t('payablesTotal')}
            </Text>
            <Group justify="space-between" align="baseline" gap="xs">
              <Text size="xl" fw={700} className={styles.money}>
                {formatIDR(data.total.amount)}
              </Text>
              <Text size="xs" fw={500} c="dimmed">
                {formatCount(data.total.count, currentLanguage)} {t('billUnit')}
              </Text>
            </Group>
          </Box>
          <DueSplit data={data} />
          <Box>
            {data.topVendors.map((vendor, index) => (
              <VendorRow
                key={vendor.id || index}
                vendor={vendor}
                total={data.total.amount}
                onOpen={open}
              />
            ))}
          </Box>
        </Stack>
      )}
    </GlassCard>
  );
}

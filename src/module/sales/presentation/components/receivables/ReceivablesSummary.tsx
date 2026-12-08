import { Box, Button, Group, Paper, Skeleton, Stack, Text, ThemeIcon, Title } from '@mantine/core';
import { IconAlertTriangle, IconChartBar, IconClockHour4, IconCoin } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type {
  ReceivableAgingFilter,
  ReceivableAgingKey,
  ReceivablesOverview,
} from '@/module/sales/domain/saleReceivables';
import { shareLabel } from '@/module/sales/domain/saleReceivables';
import { formatCompactIDR, formatCount, formatIDR } from '@/module/sales/domain/saleFormat';
import classes from './ReceivablesSummary.module.css';

const AGING_ORDER: ReceivableAgingKey[] = [
  'current',
  'days1to30',
  'days31to60',
  'days61to90',
  'over90',
];
const AGING_COLORS: Record<ReceivableAgingKey, string> = {
  current: 'var(--mantine-color-green-5)',
  days1to30: 'var(--mantine-color-yellow-5)',
  days31to60: 'var(--mantine-color-orange-5)',
  days61to90: 'var(--mantine-color-red-4)',
  over90: 'var(--mantine-color-red-6)',
};

function AgingPanel({
  overview,
  loading,
  onAgingClick,
}: Readonly<{
  overview?: ReceivablesOverview;
  loading: boolean;
  onAgingClick: (aging: ReceivableAgingFilter) => void;
}>) {
  const { t } = useTranslation('salesReceivables');
  const total = overview?.summary.total.amount ?? 0;

  return (
    <Paper withBorder radius="lg" p="md" bg="white">
      <Stack gap="md">
        <div>
          <Title order={3} fz="md">
            {t('aging.title')}
          </Title>
          <Text size="sm" c="dimmed">
            {t('aging.description')}
          </Text>
        </div>

        {loading ? (
          <Stack gap="sm">
            <Skeleton height={10} radius="xl" />
            {AGING_ORDER.map((key) => (
              <Skeleton key={key} height={30} radius="sm" />
            ))}
          </Stack>
        ) : (
          <>
            <Box
              style={{
                display: 'flex',
                height: 8,
                overflow: 'hidden',
                borderRadius: 99,
                background: 'var(--mantine-color-gray-1)',
              }}
              aria-label={t('aging.title')}
            >
              {AGING_ORDER.map((key) => {
                const amount = overview?.aging[key].amount ?? 0;
                const width = total > 0 ? (amount / total) * 100 : 0;
                return (
                  <Box
                    key={key}
                    style={{
                      width: `${width}%`,
                      minWidth: width > 0 ? 3 : 0,
                      background: AGING_COLORS[key],
                    }}
                  />
                );
              })}
            </Box>

            <Stack gap={2}>
              {AGING_ORDER.map((key) => {
                const amount = overview?.aging[key].amount ?? 0;
                const count = overview?.aging[key].count ?? 0;
                const share = amount > 0 ? shareLabel(amount, total) : null;
                return (
                  <Button
                    key={key}
                    variant="subtle"
                    color="dark"
                    h="auto"
                    p="xs"
                    onClick={() => onAgingClick(key)}
                    styles={{
                      root: { width: '100%', height: 'auto' },
                      inner: { width: '100%', justifyContent: 'flex-start' },
                      label: { width: '100%' },
                    }}
                  >
                    <Group justify="space-between" gap="xs" wrap="nowrap" w="100%">
                      <Group gap="xs" wrap="nowrap" style={{ flex: 1, minWidth: 0 }}>
                        <Box
                          w={8}
                          h={8}
                          style={{
                            flex: '0 0 auto',
                            borderRadius: 99,
                            background: AGING_COLORS[key],
                          }}
                        />
                        <Text size="sm" c="dimmed" truncate>
                          {t(`aging.${key}`)}
                        </Text>
                      </Group>
                      <Text size="xs" c="dimmed" ta="right" w={72} visibleFrom="sm">
                        {count > 0 ? t('aging.invoiceCount', { count: formatCount(count) }) : '—'}
                      </Text>
                      <Text size="sm" fw={700} ta="right" w={132} style={{ whiteSpace: 'nowrap' }}>
                        {amount > 0 ? formatIDR(amount) : '—'}
                      </Text>
                      <Text size="xs" c="dimmed" ta="right" w={34} visibleFrom="sm">
                        {share ? `${share}%` : '—'}
                      </Text>
                    </Group>
                  </Button>
                );
              })}
            </Stack>
          </>
        )}
      </Stack>
    </Paper>
  );
}

export function ReceivablesSummary({
  overview,
  loading,
  onAgingClick,
}: Readonly<{
  overview?: ReceivablesOverview;
  loading: boolean;
  onAgingClick: (aging: ReceivableAgingFilter) => void;
}>) {
  const { t } = useTranslation('salesReceivables');
  const summary = overview?.summary;
  const cards = [
    {
      key: 'total',
      value: formatCompactIDR(summary?.total.amount),
      caption: t('summary.openInvoices', { count: formatCount(summary?.total.count || 0) }),
      icon: IconChartBar,
    },
    {
      key: 'overdue',
      value: formatCompactIDR(summary?.overdue.amount),
      caption: t('summary.overdueHelp', {
        count: formatCount(summary?.overdue.count || 0),
        days: formatCount(summary?.overdue.oldestDays || 0),
      }),
      icon: IconAlertTriangle,
    },
    {
      key: 'dueSoon',
      value: formatCompactIDR(summary?.dueInSevenDays.amount),
      caption: summary?.dueInSevenDays.count
        ? t('summary.dueSoonHelp', { count: formatCount(summary.dueInSevenDays.count) })
        : t('summary.dueSoonEmpty'),
      icon: IconClockHour4,
    },
    {
      key: 'credit',
      value: formatCompactIDR(summary?.customerCredit.amount),
      caption: t('summary.creditHelp', {
        count: formatCount(summary?.customerCredit.customerCount || 0),
      }),
      icon: IconCoin,
    },
  ];

  return (
    <Stack gap="md">
      <div className={classes.grid}>
        {cards.map((card) => (
          <Paper key={card.key} withBorder radius="md" p="md" className={classes.card}>
            <Group justify="space-between" align="flex-start" wrap="nowrap">
              <Text size="xs" c="dimmed" tt="uppercase" fw={600}>
                {t(`summary.${card.key}`)}
              </Text>
              <ThemeIcon color="cyan" variant="light" radius="sm" size="md">
                <card.icon size={17} />
              </ThemeIcon>
            </Group>
            {loading ? (
              <Skeleton height={24} mt="xs" radius="sm" />
            ) : (
              <Text size="lg" fw={700} className={classes.amount}>
                {card.value}
              </Text>
            )}
            <Text size="xs" c="dimmed" mt="xs">
              {card.caption}
            </Text>
          </Paper>
        ))}
      </div>
      <AgingPanel overview={overview} loading={loading} onAgingClick={onAgingClick} />
    </Stack>
  );
}

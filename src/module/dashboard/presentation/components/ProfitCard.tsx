import { Box, Group, Skeleton, Stack, Text } from '@mantine/core';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { subtractAmounts } from '@/module/dashboard/domain/dashboardMoney';
import type { DateRange } from '@/module/dashboard/domain/monthRange';
import { routes } from '@/router/routes';
import { CardHeader } from './CardHeader';
import { CardLink } from './CardLink';
import { GlassCard } from './GlassCard';
import { formatDate, formatIDR } from './dashboardFormat';
import { signTone } from './dashboardTones';
import styles from './Details.module.css';

export type MonthProfit = {
  period: DateRange;
  previousProfit: number | null;
  summary: {
    netRevenue: number;
    totalDirectCost: number;
    totalOpex: number;
    totalOtherIncome: number;
    totalOtherExpense: number;
    totalTaxes: number;
    profitAfterTax: number;
  };
};

export function ProfitCard({ data, loading }: Readonly<{ data?: MonthProfit; loading: boolean }>) {
  const navigate = useNavigate();
  const { t, currentLanguage } = useTranslation('dashboard');
  const previous = data?.previousProfit ?? null;
  const difference =
    data && previous !== null ? subtractAmounts(data.summary.profitAfterTax, previous) : 0;
  const rows: [string, number][] = data
    ? [
        [t('profitRevenue'), data.summary.netRevenue],
        [t('profitDirectCost'), -data.summary.totalDirectCost],
        [t('profitOpex'), -data.summary.totalOpex],
        [
          t('profitOther'),
          subtractAmounts(data.summary.totalOtherIncome, data.summary.totalOtherExpense),
        ],
        ...(data.summary.totalTaxes
          ? ([[t('profitTax'), -data.summary.totalTaxes]] as [string, number][])
          : []),
      ]
    : [];
  return (
    <GlassCard h="100%">
      <CardHeader
        title={t('profitTitle')}
        subtitle={
          data &&
          t('profitPeriod', {
            start: formatDate(data.period.startDate, currentLanguage),
            end: formatDate(data.period.endDate, currentLanguage),
          })
        }
        right={
          <CardLink
            label={t('btnViewProfit')}
            onClick={() => navigate(routes.reports.incomeStatement)}
          />
        }
      />
      {loading && <Skeleton h={240} radius="md" />}
      {!loading && !data && (
        <Text size="sm" c="dimmed">
          {t('dataErrorDescription')}
        </Text>
      )}
      {!loading && data && (
        <Stack gap="md">
          <Box>
            <Text size="xs" c="dimmed">
              {t(data.summary.profitAfterTax < 0 ? 'profitLoss' : 'profitGain')}
            </Text>
            <Text
              size="xl"
              fw={700}
              className={styles.money}
              c={signTone(data.summary.profitAfterTax)}
            >
              {formatIDR(data.summary.profitAfterTax)}
            </Text>
          </Box>
          <Box>
            {rows.map(([label, value]) => (
              <Group
                key={label}
                justify="space-between"
                gap="xs"
                wrap="nowrap"
                className={styles.statementRow}
              >
                <Text size="sm" c="dimmed">
                  {label}
                </Text>
                <Text size="sm" fw={600} c={signTone(value)} className={styles.money} ta="right">
                  {value > 0 ? '+' : ''}
                  {formatIDR(value || 0)}
                </Text>
              </Group>
            ))}
          </Box>
          {previous !== null && (
            <Box className={styles.capital}>
              <Group justify="space-between" gap="xs" mb="xs">
                <Text size="sm" c="dimmed">
                  {t('profitPrevious')}
                </Text>
                <Text size="sm" className={styles.money}>
                  {formatIDR(previous)}
                </Text>
              </Group>
              <Group justify="space-between" gap="xs" className={styles.capitalTotal}>
                <Text fw={600} size="sm">
                  {t('profitDifference')}
                </Text>
                <Text fw={700} c={signTone(difference)} className={styles.money}>
                  {difference > 0 ? '+' : ''}
                  {formatIDR(difference)}
                </Text>
              </Group>
            </Box>
          )}
        </Stack>
      )}
    </GlassCard>
  );
}

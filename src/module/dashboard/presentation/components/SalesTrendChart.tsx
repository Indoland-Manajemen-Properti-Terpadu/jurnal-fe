import { useId, useState } from 'react';
import { SegmentedControl, Box, Group, Skeleton, Stack, Text, Tooltip } from '@mantine/core';
import { useTranslation } from '@/i18n';
import { getAxisMax } from '@/module/dashboard/domain/dashboardAxis';
import { getTrendTotals } from '@/module/dashboard/domain/dashboardTotals';
import type { MonthlyPoint } from '@/module/dashboard/domain/dashboardTypes';
import { CardHeader } from './CardHeader';
import classes from './dashboard.module.css';
import { formatCompact, formatIDR } from './dashboardFormat';
import { tones } from './dashboardTones';

function TrendPlot({ data, loading }: Readonly<{ data: MonthlyPoint[]; loading?: boolean }>) {
  const { t, currentLanguage } = useTranslation('dashboard');
  const gradientId = useId();
  if (loading) return <Skeleton h={280} radius="md" />;
  const max = getAxisMax(Math.max(0, ...data.map((d) => Math.max(d.invoiced, d.collected))));
  const hasData = data.some((d) => d.invoiced > 0 || d.collected > 0);
  const totals = getTrendTotals(data);
  const rate = totals.invoiced > 0 ? Math.round((100 * totals.collected) / totals.invoiced) : null;
  const series = [
    {
      label: t('legendInvoiced'),
      color: 'var(--mantine-color-blue-6)',
      field: 'invoiced' as const,
    },
    {
      label: t('legendCollected'),
      color: 'var(--mantine-color-green-6)',
      field: 'collected' as const,
    },
  ];
  return (
    <Stack gap="md">
      <Group justify="space-between" align="flex-start" gap="xs" wrap="nowrap">
        {[
          { label: t('summary6mInvoiced'), value: totals.invoiced },
          { label: t('summary6mCollected'), value: totals.collected },
          { label: t('summary6mUncollected'), value: totals.uncollected },
        ].map((item, i) => (
          <Box key={item.label}>
            <Group gap={6} wrap="nowrap">
              {series[i] && (
                <Box
                  w={10}
                  h={10}
                  bg={series[i].color}
                  style={{ borderRadius: 3, flexShrink: 0 }}
                />
              )}
              <Text size="xs" c="dimmed">
                {item.label}
              </Text>
              {i === 1 && rate !== null && (
                <Text
                  className={classes.collectionRate}
                  size="xs"
                  c={tones.positiveText}
                  fw={600}
                  title={t('collectedShare', { rate })}
                >
                  {rate}%
                </Text>
              )}
            </Group>
            <Text size="lg" fw={600} className={classes.chartAmount}>
              {formatIDR(item.value)}
            </Text>
            <Text
              className={classes.compactAmount}
              size="sm"
              fw={600}
              title={formatIDR(item.value)}
            >
              {formatCompact(item.value, currentLanguage)}
            </Text>
          </Box>
        ))}
      </Group>
      {hasData ? (
        <Box>
          <Box className={classes.chartPlot}>
            <Box className={classes.chartAxis} aria-hidden="true">
              {[1, 0.75, 0.5, 0.25, 0].map((share) => (
                <span key={share} style={{ bottom: `${share * 100}%` }}>
                  {formatCompact(max * share, currentLanguage)}
                </span>
              ))}
            </Box>
            <Box className={classes.chartBars}>
              <svg
                className={classes.areaChart}
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
                aria-hidden="true"
              >
                {series.map(({ field, color }) => {
                  const id = gradientId + field;
                  const points = data
                    .map(
                      (point, i) =>
                        `${((i + 0.5) * 100) / data.length},${100 - (100 * Math.max(0, point[field])) / max}`
                    )
                    .join(' ');
                  const inset = 50 / data.length;
                  return (
                    <g key={field}>
                      <defs>
                        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
                          <stop offset="0%" stopColor={color} stopOpacity={0.18} />
                          <stop offset="100%" stopColor={color} stopOpacity={0.01} />
                        </linearGradient>
                      </defs>
                      <polygon
                        points={`${inset},100 ${points} ${100 - inset},100`}
                        fill={`url(#${id})`}
                      />
                      <polyline
                        points={points}
                        fill="none"
                        stroke={color}
                        strokeWidth={2.25}
                        vectorEffect="non-scaling-stroke"
                        strokeLinejoin="round"
                      />
                    </g>
                  );
                })}
              </svg>
              {data.map((point) => {
                const description = `${point.label}: ${t('summary6mInvoiced')} ${formatIDR(point.invoiced)}, ${t('tooltipCollected')} ${formatIDR(point.collected)}`;
                return (
                  <Tooltip
                    key={point.key}
                    label={
                      <Box className={classes.chartTooltip}>
                        <Text fw={600} size="sm" className={classes.chartTooltipDate}>
                          {point.label}
                        </Text>
                        <Group justify="space-between" gap="lg" wrap="nowrap">
                          <Text size="xs">{t('summary6mInvoiced')}</Text>
                          <Text size="xs" fw={600} className={classes.numeric}>
                            {formatIDR(point.invoiced)}
                          </Text>
                        </Group>
                        <Group justify="space-between" gap="lg" wrap="nowrap">
                          <Text size="xs">{t('tooltipCollected')}</Text>
                          <Text size="xs" fw={600} className={classes.numeric}>
                            {formatIDR(point.collected)}
                          </Text>
                        </Group>
                      </Box>
                    }
                    events={{ hover: true, focus: true, touch: true }}
                  >
                    <button type="button" className={classes.chartColumn} aria-label={description}>
                      {[point.invoiced, point.collected].map((value, index) => (
                        <span
                          key={series[index].label}
                          className={classes.plotPoint}
                          style={{
                            bottom: `${Math.max(0, value / max) * 100}%`,
                            borderColor: series[index].color,
                          }}
                        />
                      ))}
                    </button>
                  </Tooltip>
                );
              })}
            </Box>
          </Box>
          <Box className={classes.chartLabels} mt="xs">
            {data.map((point) => (
              <Text key={point.key} size="xs" c="dimmed">
                {point.label}
              </Text>
            ))}
          </Box>
        </Box>
      ) : (
        <Text c="dimmed" size="sm" py="xl" ta="center">
          {t('noTrendData')}
        </Text>
      )}
    </Stack>
  );
}
export function SalesTrendChart({
  data,
  loading,
  error,
}: Readonly<{ data: MonthlyPoint[]; loading: boolean; error: boolean }>) {
  const { t } = useTranslation('dashboard');
  const [months, setMonths] = useState('6');
  return (
    <>
      <CardHeader
        title={t('trendTitle')}
        subtitle={t('trendSubtitle')}
        right={
          <SegmentedControl
            aria-label={t('trendTitle')}
            size="xs"
            value={months}
            onChange={setMonths}
            data={['3', '6'].map((value) => ({
              value,
              label: t('months', { count: value }),
            }))}
          />
        }
      />
      {error ? (
        <Text size="sm" c="dimmed">
          {t('dataErrorDescription')}
        </Text>
      ) : (
        <TrendPlot data={data.slice(-Number(months))} loading={loading} />
      )}
    </>
  );
}

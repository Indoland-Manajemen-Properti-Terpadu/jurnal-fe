import { Divider, Group, Paper, Select, SegmentedControl, Stack, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';

export type BudgetPeriodMode = 'month' | 'range' | 'year';

type Props = {
  months: { value: string; label: string }[];
  periodMode: BudgetPeriodMode;
  setPeriodMode: (value: BudgetPeriodMode) => void;
  month: string;
  setMonth: (value: string) => void;
  fromMonth: string;
  setFromMonth: (value: string) => void;
  toMonth: string;
  setToMonth: (value: string) => void;
  selectedPeriod: string;
};

export function BudgetPeriodToolbar({
  months,
  periodMode,
  setPeriodMode,
  month,
  setMonth,
  fromMonth,
  setFromMonth,
  toMonth,
  setToMonth,
  selectedPeriod,
}: Props) {
  const { t, currentLanguage } = useTranslation('budgeting');
  const todayLabel = new Intl.DateTimeFormat(currentLanguage === 'id' ? 'id-ID' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date());

  return (
    <Paper withBorder radius="lg" p={0}>
      <Stack gap={0}>
        <Group justify="space-between" p="md" wrap="wrap">
          <div>
            <Text fw={700}>{t('period')}</Text>
            <Text size="sm" c="dimmed">
              {t('periodHelp')}
            </Text>
          </div>
          <div style={{ textAlign: 'right' }}>
            <Text size="sm" c="dimmed">
              {t('selectedPeriod')}
            </Text>
            <Text fw={700}>{selectedPeriod}</Text>
          </div>
        </Group>
        <Divider />
        <Group align="flex-end" p="md" gap="md" wrap="wrap">
          <Stack gap={4}>
            <Text size="sm" fw={600}>
              {t('show')}
            </Text>
            <SegmentedControl
              data={[
                { value: 'month', label: t('oneMonth') },
                { value: 'range', label: t('monthRange') },
                { value: 'year', label: t('wholeYear') },
              ]}
              value={periodMode}
              onChange={(value) => setPeriodMode(value as BudgetPeriodMode)}
            />
          </Stack>
          {periodMode === 'month' && (
            <Select
              label={t('month')}
              data={months}
              value={month}
              onChange={(value) => value && setMonth(value)}
              w={160}
            />
          )}
          {periodMode === 'range' && (
            <>
              <Select
                label={t('fromMonth')}
                data={months}
                value={fromMonth}
                onChange={(value) => value && setFromMonth(value)}
                w={160}
              />
              <Select
                label={t('toMonth')}
                data={months}
                value={toMonth}
                onChange={(value) => value && setToMonth(value)}
                w={160}
              />
            </>
          )}
        </Group>
        <Divider />
        <Text size="sm" c="dimmed" p="md">
          {t('actualThrough', { date: todayLabel })}
        </Text>
      </Stack>
    </Paper>
  );
}

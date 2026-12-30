import { Group, Select, Text, TextInput } from '@mantine/core';
import { useTranslation } from '@/i18n';
import { useSalesPeriod, type SalesPeriod } from '../../hooks/useSalesPeriod';

const PERIODS: SalesPeriod[] = ['month', 'lastMonth', 'quarter', 'year', 'lastYear', 'custom'];

export function SalesPeriodFilter({ allowAll = true }: Readonly<{ allowAll?: boolean }>) {
  const { t } = useTranslation('sales');
  const { period, range, setPeriod, setRange } = useSalesPeriod(allowAll);
  const options = allowAll ? [...PERIODS, 'all' as const] : PERIODS;
  const reversed = Boolean(range[0] && range[1] && range[0] > range[1]);
  return (
    <Group gap="xs" wrap="wrap" align="flex-end">
      <Select
        aria-label={t('period.label')}
        data={options.map((value) => ({ value, label: t(`period.${value}`) }))}
        value={period}
        onChange={(value) => setPeriod((value as SalesPeriod) || 'month')}
        allowDeselect={false}
        w={180}
      />
      <TextInput
        type="date"
        aria-label={t('period.from')}
        value={range[0] || ''}
        error={reversed}
        onChange={(event) => setRange([event.currentTarget.value || null, range[1]])}
        w={160}
      />
      <Text size="sm" pb={8}>
        s.d.
      </Text>
      <TextInput
        type="date"
        aria-label={t('period.to')}
        value={range[1] || ''}
        error={reversed}
        onChange={(event) => setRange([range[0], event.currentTarget.value || null])}
        w={160}
      />
      {reversed && (
        <Text size="xs" c="red" w="100%" role="alert">
          {t('period.reversed')}
        </Text>
      )}
    </Group>
  );
}

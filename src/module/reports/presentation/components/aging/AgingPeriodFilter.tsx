import { Box, Group, Select, Text } from '@mantine/core';
import { DateInput } from '@mantine/dates';
import { IconCalendar } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import {
  AGING_PRESETS,
  agingDateOf,
  agingDateProblem,
  type AgingPeriod,
} from '@/module/reports/domain/agingPeriod';
import { dateOnly, type PeriodPreset } from '@/module/reports/domain/reportFormat';
import { parseDayFirstDate } from '@/utils/parseDayFirstDate';
import classes from '../../pages/AgingReportPage.module.css';

const DATE_FORMAT = 'DD/MM/YYYY';

const parseTyped = (text: string) => {
  const date = parseDayFirstDate(text);
  return date && dateOnly(date);
};

/** The period choice and its one date: aging is a position, so there is no start date that hides old invoices. */
export function AgingPeriodFilter({
  period,
  today,
  onChange,
}: {
  period: AgingPeriod;
  today: string;
  onChange: (period: AgingPeriod) => void;
}) {
  const { t } = useTranslation('reports');
  const date = agingDateOf(period, today);
  const problem = agingDateProblem(date, today);

  return (
    <Box className={classes.period}>
      <Text size="sm" fw={500} mb={6}>
        {t('aging.asOf')}
      </Text>
      <Group gap="xs" align="flex-start">
        <Select
          aria-label={t('aging.period')}
          data={AGING_PRESETS.map((value) => ({ value, label: t(`aging.preset.${value}`) }))}
          value={period.preset}
          onChange={(preset) => preset && onChange({ preset: preset as PeriodPreset, date })}
          allowDeselect={false}
          className={classes.periodField}
        />
        <DateInput
          aria-label={t('aging.asOf')}
          value={date}
          onChange={(value) => onChange({ preset: 'custom', date: value })}
          dateParser={parseTyped}
          // Without maxDate, so a typed future date gets its message instead of being ignored.
          excludeDate={(day) => day > today}
          valueFormat={DATE_FORMAT}
          placeholder={DATE_FORMAT}
          leftSection={<IconCalendar size={16} />}
          clearable
          allowDeselect={false}
          error={problem && t(`aging.dateProblem.${problem}`)}
          className={classes.periodField}
        />
      </Group>
    </Box>
  );
}

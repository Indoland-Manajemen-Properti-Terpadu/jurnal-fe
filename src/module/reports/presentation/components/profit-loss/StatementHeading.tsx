import { Stack, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { ProfitLossStatement } from '@/module/reports/domain/profitLoss.types';
import classes from './ProfitLossStatementTable.module.css';

export const displayLongDate = (value: string, language: string) => {
  if (!value) return '';
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(year, month - 1, day);
  return date.toLocaleDateString(language === 'id' ? 'id-ID' : 'en-US', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

interface HeadingProps {
  company?: string;
  title: string;
  current: ProfitLossStatement;
  compare: ProfitLossStatement | null;
  group?: string;
}

export function StatementHeading({ company, title, current, compare, group }: HeadingProps) {
  const { t, currentLanguage } = useTranslation('reports');
  const period = ({ from, to }: ProfitLossStatement) =>
    [
      displayLongDate(from, currentLanguage),
      t('profitLoss.periodUntil'),
      displayLongDate(to, currentLanguage),
    ].join(' ');
  return (
    <Stack gap={4} className={classes.reportHeading}>
      {company && <Text size="sm">{company}</Text>}
      <Text size="lg" fw={700}>
        {title}
      </Text>
      <Text size="sm">
        {group && group + ' · '}
        {period(current)}
        {compare && ' ' + t('profitLoss.versus') + ' ' + period(compare)}
      </Text>
    </Stack>
  );
}

import { Alert, Anchor, Stack, Text } from '@mantine/core';
import { IconAlertTriangle } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import type { BalanceSheetWarning } from '@/module/reports/domain/balanceSheet.types';
import { displayLongDate, formatMoney } from '@/module/reports/domain/reportFormat';
import { useTranslation } from '@/i18n';
import { routes } from '@/router/routes';

interface BalanceSheetWarningsProps {
  warnings: BalanceSheetWarning[];
  precision: number;
  negativeFormat?: 'minus' | 'parentheses';
}

export function BalanceSheetWarnings({
  warnings,
  precision,
  negativeFormat,
}: BalanceSheetWarningsProps) {
  const { t, currentLanguage } = useTranslation('reports');
  if (warnings.length === 0) return null;

  const hasUnmapped = warnings.some((warning) => warning.status === 'Periksa akun');
  const translatedStatus = (status: string) => {
    if (status === 'Periksa akun') return t('balanceSheet.checkAccount');
    if (status === 'Saldo kas negatif') return t('balanceSheet.negativeCash');
    return status;
  };

  return (
    <Alert
      color="orange"
      radius="lg"
      icon={<IconAlertTriangle size={20} />}
      title={t('balanceSheet.warningTitle', { count: warnings.length })}
    >
      <Stack gap="xs">
        {warnings.map((warning, index) => (
          <Text
            size="sm"
            key={`${warning.accountNumber}-${warning.date}-${warning.status}-${index}`}
          >
            {translatedStatus(warning.status)} · {warning.accountNumber ?? '–'}{' '}
            {warning.accountName} ·{' '}
            {t(
              warning.period === 'comparison'
                ? 'balanceSheet.comparisonPeriod'
                : 'balanceSheet.currentPeriod'
            )}{' '}
            {displayLongDate(warning.date, currentLanguage)} ·{' '}
            {formatMoney(warning.balance, precision, negativeFormat)}
          </Text>
        ))}
        {hasUnmapped && (
          <Anchor component={Link} to={routes.chartOfAccounts.main} size="sm" fw={600}>
            {t('balanceSheet.openChartOfAccounts')}
          </Anchor>
        )}
      </Stack>
    </Alert>
  );
}

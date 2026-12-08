import { Alert, Anchor, Button, Group, Skeleton, Stack, Text } from '@mantine/core';
import { IconAlertTriangle, IconScale } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import {
  comparePayablesToGl,
  getPayablesGlBalance,
} from '@/module/purchases/domain/payablesReport';
import { formatAmount, formatDay } from '@/module/purchases/presentation/components/shared/format';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import { usePayablesReconciliation } from '@/module/purchases/presentation/hooks/usePayablesReconciliation';
import { routes } from '@/router/routes';

const LIABILITY_ACCOUNT = '2-10200';

interface PayablesReconciliationCardProps {
  asOf: string;
  payablesTotal: number;
  precision?: number;
}

/** Compares the report total with the credit-normal year-to-date balance in GL account 2-10200. */
export const PayablesReconciliationCard = ({
  asOf,
  payablesTotal,
  precision,
}: Readonly<PayablesReconciliationCardProps>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const report = usePayablesReconciliation(asOf, true);
  const ledgerAmount = report.data
    ? getPayablesGlBalance(report.data.accounts, LIABILITY_ACCOUNT)
    : null;
  const comparison = comparePayablesToGl(payablesTotal, ledgerAmount, precision);
  const action = report.allowed ? (
    <Anchor component={Link} to={routes.reports.trialBalance} size="xs">
      {t('reports.reconciliation.trialBalanceLink')}
    </Anchor>
  ) : undefined;

  return (
    <SectionCard
      icon={IconScale}
      title={t('reports.reconciliation.title')}
      subtitle={t('reports.reconciliation.asOf', { date: formatDay(asOf, currentLanguage) })}
      action={action}
      plain
    >
      <Stack gap={2}>
        <Group gap="sm" align="center">
          <Text fw={700} fz="xl" style={{ fontVariantNumeric: 'tabular-nums' }}>
            {formatAmount(payablesTotal, precision)}
          </Text>
          {comparison.status !== 'unavailable' && (
            <Text size="xs" c={comparison.status === 'match' ? 'green' : 'orange'} fw={700}>
              {comparison.status === 'match'
                ? t('reports.reconciliation.match')
                : t('reports.reconciliation.difference')}
            </Text>
          )}
        </Group>
        <Text size="xs" c="dimmed">
          {t('reports.reconciliation.summaryHint')}
        </Text>
      </Stack>
      {report.accessLoading || report.isLoading ? (
        <Stack gap="sm" aria-label={t('common.loading')}>
          <Skeleton height={18} />
          <Skeleton height={18} />
        </Stack>
      ) : report.accessError ? (
        <Alert color="orange" title={t('reports.reconciliation.unavailable')}>
          {t('reports.reconciliation.unavailable')}
        </Alert>
      ) : !report.allowed ? (
        <Text size="sm" c="dimmed">
          {t('reports.reconciliation.noAccess')}
        </Text>
      ) : report.isError ? (
        <Stack gap="xs" align="flex-start">
          <Alert
            color="orange"
            icon={<IconAlertTriangle size={16} />}
            title={t('reports.reconciliation.unavailable')}
          >
            {t('reports.reconciliation.unavailable')}
          </Alert>
          <Button variant="subtle" size="compact-xs" onClick={() => report.refetch()}>
            {t('reports.reconciliation.retry')}
          </Button>
        </Stack>
      ) : comparison.status === 'unavailable' || ledgerAmount === null ? (
        <Text size="sm" c="dimmed">
          {t('reports.reconciliation.unavailable')}
        </Text>
      ) : (
        <Stack gap="sm">
          <Group justify="space-between" gap="md">
            <Text size="sm" c="dimmed">
              {t('reports.reconciliation.payables')}
            </Text>
            <Text size="sm" fw={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatAmount(payablesTotal, precision)}
            </Text>
          </Group>
          <Group justify="space-between" gap="md">
            <Text size="sm" c="dimmed">
              {t('reports.reconciliation.ledger')}
            </Text>
            <Text size="sm" fw={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
              {formatAmount(ledgerAmount, precision)}
            </Text>
          </Group>
          {comparison.status === 'difference' && (
            <Alert
              color="orange"
              icon={<IconAlertTriangle size={16} />}
              title={t('reports.reconciliation.difference')}
            >
              {comparison.difference !== null
                ? formatAmount(comparison.difference, precision)
                : undefined}
            </Alert>
          )}
        </Stack>
      )}
    </SectionCard>
  );
};

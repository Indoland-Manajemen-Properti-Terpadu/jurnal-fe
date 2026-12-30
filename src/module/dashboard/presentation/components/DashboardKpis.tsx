import type { CSSProperties } from 'react';
import { Box } from '@mantine/core';
import {
  IconClockExclamation,
  IconFileInvoice,
  IconTrendingUp,
  IconWallet,
} from '@tabler/icons-react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { shareLabel } from '@/module/dashboard/domain/dashboardTotals';
import type { ReceivablesOverview } from '@/module/dashboard/domain/partyBalances';
import { routes } from '@/router/routes';
import classes from './dashboard.module.css';
import { formatCount, formatIDR } from './dashboardFormat';
import { KpiTile } from './KpiTile';

type Figure<T> = { data?: T; loading: boolean };

export function DashboardKpis({
  cash,
  receivables,
  monthSales,
  onOpenMonth,
}: Readonly<{
  cash: Figure<{ amount: number; accounts: number }>;
  /** Left out for a role that may not read the figure. */
  receivables?: Figure<ReceivablesOverview>;
  monthSales?: Figure<{ amount: number; count: number }>;
  onOpenMonth: () => void;
}>) {
  const navigate = useNavigate();
  const { t, currentLanguage } = useTranslation('dashboard');
  const total = receivables?.data?.total;
  const overdue = receivables?.data?.overdue;
  const count = 1 + (receivables ? 2 : 0) + (monthSales ? 1 : 0);
  return (
    <Box className={classes.kpiStrip} style={{ '--kpi-count': count } as CSSProperties}>
      <KpiTile
        icon={IconWallet}
        label={t('kpiCashLabel')}
        value={cash.data ? formatIDR(cash.data.amount) : '—'}
        loading={cash.loading}
        hint={
          cash.data && t('kpiCashHint', { count: formatCount(cash.data.accounts, currentLanguage) })
        }
        onClick={() => navigate(routes.bankCash.main)}
      />
      {receivables && (
        <>
          <KpiTile
            icon={IconFileInvoice}
            label={t('kpiReceivableLabel')}
            value={total ? formatIDR(total.amount) : '—'}
            loading={receivables.loading}
            hint={
              total && t('kpiReceivableHint', { count: formatCount(total.count, currentLanguage) })
            }
            onClick={() => navigate(routes.sales.receivables)}
          />
          <KpiTile
            icon={IconClockExclamation}
            label={t('kpiOverdueLabel')}
            value={overdue ? formatIDR(overdue.amount) : '—'}
            loading={receivables.loading}
            hint={
              overdue &&
              (overdue.count
                ? t('overdueSummary', {
                    count: formatCount(overdue.count, currentLanguage),
                    rate: shareLabel(overdue.amount, total?.amount ?? 0),
                  })
                : t('kpiOverdueHintClear'))
            }
            onClick={() => navigate(routes.sales.receivables)}
          />
        </>
      )}
      {monthSales && (
        <KpiTile
          icon={IconTrendingUp}
          label={t('kpiRevenueLabel')}
          value={monthSales.data ? formatIDR(monthSales.data.amount) : '—'}
          loading={monthSales.loading}
          hint={
            monthSales.data &&
            t('netHint', { count: formatCount(monthSales.data.count, currentLanguage) })
          }
          onClick={onOpenMonth}
        />
      )}
    </Box>
  );
}

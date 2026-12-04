import { useQuery } from '@tanstack/react-query';
import { useTranslation } from '@/i18n';
import { trialBalanceApi, TRIAL_BALANCE_MENU_ID } from '@/module/reports';
import { useMyGrants } from '@/module/user-management';

/** Reads the year-to-date trial balance only for users who can read that report. */
export const usePayablesReconciliation = (asOf: string, enabled: boolean) => {
  const { t } = useTranslation('reports');
  const grants = useMyGrants();
  const startDate = `${asOf.slice(0, 4)}-01-01`;
  const allowed = grants.isReady && grants.can(TRIAL_BALANCE_MENU_ID, 'read');
  const query = useQuery({
    queryKey: ['trial-balance', startDate, asOf, false],
    queryFn: () =>
      trialBalanceApi.getReport(
        { startDate, endDate: asOf },
        { fallbackMessage: t('trialBalance.loadFailedMessage'), allAccounts: true }
      ),
    enabled: enabled && allowed,
    staleTime: 60_000,
  });
  return {
    ...query,
    accessLoading: grants.isLoading,
    accessError: grants.isError,
    allowed,
  };
};

import { useState } from 'react';
import { format, parseISO, subMonths, endOfMonth, isLastDayOfMonth } from 'date-fns';
import { useMutation, useQuery } from '@tanstack/react-query';
import { notifications } from '@mantine/notifications';
import { useTranslation } from '@/i18n';
import { useMyGrants } from '@/module/user-management';
import type { EquityView } from '../../domain/equityStatement';
import {
  getProfitLossComparisonRange,
  type ProfitLossComparisonPreset,
} from '../../domain/profitLossPeriod';
import { getEquityStatement, exportEquityStatement } from '../../infrastructure/equityStatementApi';
import { saveBlob } from '../../infrastructure/saveBlob';
import { isRequestCanceled } from '../../infrastructure/requestCancel';
import { useReportPeriod } from './useReportPeriod';
import { useAbortableRequest } from './useAbortableRequest';

function previousMonthRange({ startDate, endDate }: { startDate: string; endDate: string }) {
  const end = parseISO(endDate);
  const priorEnd = subMonths(end, 1);
  return {
    startDate: format(subMonths(parseISO(startDate), 1), 'yyyy-MM-dd'),
    endDate: format(isLastDayOfMonth(end) ? endOfMonth(priorEnd) : priorEnd, 'yyyy-MM-dd'),
  };
}

export function useEquityChangeReport() {
  const { t, currentLanguage } = useTranslation('reports');
  const { can, isReady } = useMyGrants();
  const allowed = !isReady || can('JP-GL-EC', 'read');
  const request = useAbortableRequest();
  const period = useReportPeriod('this_month', request.abort);
  const [comparisonPreset, setComparisonPreset] = useState<ProfitLossComparisonPreset>('none');
  const [customComparePeriod, setCustomComparePeriod] = useState({ startDate: '', endDate: '' });
  const [selection, setView] = useState<EquityView>('summary');
  const [breakdown, setBreakdown] = useState<'month' | 'year' | undefined>();
  const comparePeriod =
    comparisonPreset === 'previous_period' &&
    period.period.startDate.slice(0, 7) === period.period.endDate.slice(0, 7)
      ? previousMonthRange(period.period)
      : getProfitLossComparisonRange(comparisonPreset, period.period, customComparePeriod);
  const params = {
    ...period.period,
    lang: currentLanguage,
    breakdown,
    compareStartDate: comparePeriod?.startDate,
    compareEndDate: comparePeriod?.endDate,
  };
  const query = useQuery({
    queryKey: ['equity-change', params],
    queryFn: ({ signal }) => getEquityStatement(params, signal),
    enabled: allowed,
    retry: false,
  });
  const view = query.data?.tables[selection] ? selection : 'summary';
  const download = useMutation({
    mutationFn: (type: 'pdf' | 'csv' | 'xlsx') =>
      exportEquityStatement(params, view, type, request.start()),
    onSuccess: ({ blob, filename }) => saveBlob(blob, filename),
    onError: (error) => {
      if (!isRequestCanceled(error)) {
        notifications.show({ color: 'red', message: t('common.exportRetry') });
      }
    },
  });
  return {
    allowed,
    query,
    view,
    setView,
    download,
    filters: {
      breakdown,
      onBreakdownChange: (next: 'month' | 'year' | undefined) => {
        setBreakdown(next);
        setComparisonPreset('none');
        if (!next && breakdown) period.selectPreset('this_month');
        if (next) {
          const end = new Date();
          const start = new Date(
            end.getFullYear() - (next === 'year' ? 2 : 0),
            next === 'month' ? end.getMonth() - 5 : 0,
            1
          );
          period.applyRange({
            startDate: format(start, 'yyyy-MM-dd'),
            endDate: format(end, 'yyyy-MM-dd'),
          });
        }
      },
      preset: period.preset,
      onPresetChange: period.selectPreset,
      period: period.period,
      onPeriodChange: period.applyRange,
      comparisonPreset,
      onComparisonPresetChange: setComparisonPreset,
      customComparePeriod,
      onCustomComparePeriodChange: setCustomComparePeriod,
      comparePeriod,
    },
  };
}

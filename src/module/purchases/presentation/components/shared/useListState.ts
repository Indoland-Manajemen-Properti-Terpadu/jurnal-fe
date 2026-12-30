import { useState } from 'react';
import { useDebouncedValue } from '@mantine/hooks';
import { useSearchParams } from 'react-router-dom';
import {
  periodFromUrl,
  purchasePeriodDates,
  type PurchasePeriodKey,
} from '@/module/purchases/domain/purchasePeriod';

/** Search, status filter and page of one list; changing a filter returns to the first page. */
export const useListState = (initialStatus = '') => {
  const [urlParams, setUrlParams] = useSearchParams();
  const periodState = periodFromUrl(urlParams);
  const [searchInput, setSearchInput] = useState(() => urlParams.get('search') ?? '');
  const [debouncedSearch] = useDebouncedValue(searchInput, 350);
  const status = urlParams.get('status') ?? initialStatus;
  const page = Math.max(1, Number(urlParams.get('page')) || 1);
  const limit = [10, 20, 50].includes(Number(urlParams.get('limit')))
    ? Number(urlParams.get('limit'))
    : 10;
  const update = (values: Record<string, string | null>) => {
    const next = new URLSearchParams(urlParams);
    Object.entries(values).forEach(([key, value]) => {
      if (value) next.set(key, value);
      else next.delete(key);
    });
    setUrlParams(next, { replace: true });
  };

  return {
    searchInput,
    setSearch: (value: string) => {
      setSearchInput(value);
      update({ search: value, page: null });
    },
    status,
    setStatus: (value: string | null) => {
      update({ status: value, page: null });
    },
    extra: (key: string) => urlParams.get(key),
    setExtra: (key: string, value: string | null) => update({ [key]: value, page: null }),
    page,
    setPage: (value: number) => update({ page: value === 1 ? null : String(value) }),
    limit,
    setLimit: (value: number) => {
      update({ limit: value === 10 ? null : String(value), page: null });
    },
    ...periodState,
    setPeriod: (period: PurchasePeriodKey) =>
      update({
        period,
        startDate: null,
        endDate: null,
        page: null,
      }),
    setDate: (bound: 'startDate' | 'endDate', value: string) => {
      const dates =
        periodState.period === 'custom' ? periodState : purchasePeriodDates(periodState.period);
      const other = bound === 'startDate' ? 'endDate' : 'startDate';
      const otherValue = dates[other];
      update({
        period: 'custom',
        [bound]: value,
        [other]:
          value && otherValue && (bound === 'startDate' ? value > otherValue : value < otherValue)
            ? value
            : otherValue,
        page: null,
      });
    },
    reset: () => {
      setSearchInput('');
      update({
        search: null,
        status: null,
        kind: null,
        tag: null,
        period: 'this_month',
        startDate: null,
        endDate: null,
        page: null,
      });
    },
    isFiltered: Boolean(
      searchInput.trim() ||
      status ||
      urlParams.get('kind') ||
      urlParams.get('tag') ||
      periodState.period !== 'this_month'
    ),
    /** Query params shared by every purchasing list. */
    params: {
      page,
      limit,
      search: debouncedSearch.trim(),
      status,
      period: periodState.period,
      ...(periodState.period === 'custom'
        ? {
            startDate: periodState.startDate || undefined,
            endDate: periodState.endDate || undefined,
          }
        : {}),
      sortBy: 'createdAt',
      sortOrder: 'desc' as const,
    },
  };
};

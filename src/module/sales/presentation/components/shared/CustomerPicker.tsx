import { useEffect, useMemo, useState } from 'react';
import { Loader, Select } from '@mantine/core';
import { useDebouncedValue } from '@mantine/hooks';
import { useTranslation } from '@/i18n';
import type { CustomerSummary } from '@/module/sales/domain/saleCustomer';
import { useCustomerById, useCustomerSearchInfinite } from '../../hooks/useSaleQueries';

type CustomerPickerProps = {
  value: string | null;
  /** The user picked (or cleared) a customer. */
  onChange: (id: string | null, customer: CustomerSummary | null) => void;
  /** The customer behind `value` became known (also for a value set before the picker opened). */
  onResolved?: (customer: CustomerSummary | null) => void;
  label?: string;
  placeholder?: string;
  error?: React.ReactNode;
  withAsterisk?: boolean;
  size?: 'xs' | 'sm' | 'md';
  width?: React.ComponentProps<typeof Select>['w'];
};

/**
 * Finds a customer by typing, asking the server 10 at a time as the list is scrolled. The chosen
 * customer stays in the list (and is fetched by id when it is not among the results, for instance
 * when a draft is reopened).
 */
export function CustomerPicker({
  value,
  onChange,
  onResolved,
  label,
  placeholder,
  error,
  withAsterisk,
  size,
  width,
}: Readonly<CustomerPickerProps>) {
  const { t } = useTranslation('sales');
  const [search, setSearch] = useState('');
  const [debounced] = useDebouncedValue(search, 300);
  const [picked, setPicked] = useState<CustomerSummary | null>(null);

  // Mantine writes the chosen name into the search box; that is not something to search for.
  const known = picked && picked.id === value ? picked : null;
  const term = known && search === known.name ? '' : debounced.trim();
  const results = useCustomerSearchInfinite(term);
  const customers = useMemo(
    () => results.data?.pages.flatMap((page) => page.items) ?? [],
    [results.data]
  );
  const found = customers.find((customer) => customer.id === value) ?? known;
  const byId = useCustomerById(value, !found);
  const selected = found ?? byId.data ?? null;

  const resolvedKey = selected ? `${selected.id}|${selected.emails.join(',')}` : '';
  useEffect(() => {
    onResolved?.(selected);
    // Reported once per distinct customer, not on every render.
  }, [resolvedKey]);

  const options = useMemo(() => {
    const list = customers.map((customer) => ({
      value: customer.id,
      label: customer.name,
    }));
    if (selected && !list.some((option) => option.value === selected.id)) {
      list.unshift({ value: selected.id, label: selected.name });
    }
    return list;
  }, [customers, selected]);

  const waiting = results.isFetching || search !== debounced;

  return (
    <Select
      label={label}
      placeholder={placeholder ?? t('customerPicker.placeholder')}
      withAsterisk={withAsterisk}
      size={size}
      w={width}
      error={error}
      data={options}
      value={value}
      searchable
      clearable
      allowDeselect
      searchValue={search}
      onSearchChange={setSearch}
      filter={({ options: all }) => all}
      scrollAreaProps={{
        onBottomReached: () => {
          if (search === debounced && results.hasNextPage && !results.isFetchingNextPage) {
            void results.fetchNextPage();
          }
        },
      }}
      nothingFoundMessage={waiting ? t('customerPicker.searching') : t('customerPicker.empty')}
      rightSection={waiting ? <Loader size={14} /> : undefined}
      onChange={(id) => {
        const customer = id ? (customers.find((c) => c.id === id) ?? null) : null;
        setPicked(customer);
        onChange(id, customer);
      }}
    />
  );
}

export default CustomerPicker;

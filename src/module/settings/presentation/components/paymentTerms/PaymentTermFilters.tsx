import { Box, Group, Select, Tabs, TextInput } from '@mantine/core';
import { IconBox, IconCategory, IconSearch, IconTool, IconWorld } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import {
  STATUS_FILTERS,
  type usePaymentTermListParams,
} from '@/module/settings/presentation/hooks/usePaymentTermListParams';

type Props = {
  filters: ReturnType<typeof usePaymentTermListParams>;
  counts: Record<string, number | undefined>;
};

/** Applies-to tabs with search and status underneath. */
export function PaymentTermFilters({ filters, counts }: Readonly<Props>) {
  const { t: st } = useTranslation('settings');

  return (
    <>
      <Tabs
        value={filters.appliesTo ?? 'all'}
        onChange={(value) => filters.setAppliesTo(value === 'all' ? null : value)}
        color="primary"
        variant="pills"
        radius="md"
      >
        <Tabs.List px="lg" py="sm" style={{ flexWrap: 'wrap' }}>
          <Tabs.Tab value="all" leftSection={<IconCategory size={16} />}>
            {st('paymentTerm.filterAll')} ({counts.all ?? '…'})
          </Tabs.Tab>
          <Tabs.Tab value="service" leftSection={<IconTool size={16} />}>
            {st('paymentTerm.appliesTo.service')} ({counts.service ?? '…'})
          </Tabs.Tab>
          <Tabs.Tab value="goods" leftSection={<IconBox size={16} />}>
            {st('paymentTerm.appliesTo.goods')} ({counts.goods ?? '…'})
          </Tabs.Tab>
          <Tabs.Tab value="both" leftSection={<IconWorld size={16} />}>
            {st('paymentTerm.appliesTo.both')} ({counts.both ?? '…'})
          </Tabs.Tab>
        </Tabs.List>
      </Tabs>
      <Box
        bg="var(--jurnal-color-table-header)"
        px="lg"
        py="sm"
        style={{ borderBlock: '1px solid var(--mantine-color-gray-2)' }}
      >
        <Group gap="sm" wrap="wrap">
          <TextInput
            placeholder={st('paymentTerm.search')}
            aria-label={st('paymentTerm.search')}
            leftSection={<IconSearch size={16} />}
            value={filters.searchInput}
            onChange={(event) => filters.setSearchInput(event.currentTarget.value)}
            w={{ base: '100%', sm: 260 }}
            radius="md"
          />
          <Select
            aria-label={st('paymentTerm.filterStatus')}
            placeholder={`${st('paymentTerm.filterStatus')}: ${st('paymentTerm.filterAll')}`}
            data={STATUS_FILTERS.map((value) => ({
              value,
              label: st(`paymentTerm.status.${value}`),
            }))}
            value={filters.status ?? null}
            onChange={filters.setStatus}
            clearable
            radius="md"
            w={{ base: '100%', sm: 190 }}
          />
        </Group>
      </Box>
    </>
  );
}

export default PaymentTermFilters;

import { Group, Select, TextInput } from '@mantine/core';
import { IconSearch } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { RetentionRow } from '@/module/purchases/domain/retention';

interface RetentionFiltersProps {
  search: string;
  vendor: string | null;
  status: string | null;
  rows: RetentionRow[];
  onSearchChange: (value: string) => void;
  onVendorChange: (value: string | null) => void;
  onStatusChange: (value: string | null) => void;
}

export const RetentionFilters = ({
  search,
  vendor,
  status,
  rows,
  onSearchChange,
  onVendorChange,
  onStatusChange,
}: Readonly<RetentionFiltersProps>) => {
  const { t } = useTranslation('purchases');
  const vendors = Array.from(new Set(rows.map((row) => row.vendorName).filter(Boolean)))
    .sort((first, second) => first.localeCompare(second))
    .map((name) => ({ value: name, label: name }));
  const statuses = Array.from(
    new Set(rows.map((row) => row.stateLabel || row.state).filter(Boolean))
  )
    .sort((first, second) => first.localeCompare(second))
    .map((value) => ({
      value,
      label: value.charAt(0).toLocaleUpperCase() + value.slice(1).toLocaleLowerCase(),
    }));

  return (
    <Group px="md" py="sm" gap="sm" bg="var(--jurnal-color-surface-hover)" wrap="wrap">
      <TextInput
        aria-label={t('reports.search')}
        placeholder={t('reports.retentionSearchPlaceholder')}
        leftSection={<IconSearch size={16} />}
        value={search}
        onChange={(event) => onSearchChange(event.currentTarget.value)}
        w={{ base: '100%', sm: 320 }}
      />
      <Select
        clearable
        searchable
        aria-label={t('reports.retentionVendorFilter')}
        placeholder={t('reports.allRecipients')}
        data={vendors}
        value={vendor}
        onChange={onVendorChange}
        w={{ base: '100%', sm: 220 }}
      />
      <Select
        clearable
        aria-label={t('reports.retentionStatusFilter')}
        placeholder={t('reports.allRetentionStatuses')}
        data={statuses}
        value={status}
        onChange={onStatusChange}
        w={{ base: '100%', sm: 220 }}
      />
    </Group>
  );
};

import { Box, Group, Select, TextInput } from '@mantine/core';
import { IconSearch } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';

export function TaxListFilters({
  search,
  accountFilter,
  onSearchChange,
  onAccountFilterChange,
}: Readonly<{
  search: string;
  accountFilter: string;
  onSearchChange: (value: string) => void;
  onAccountFilterChange: (value: string) => void;
}>) {
  const { t } = useTranslation('settings');
  return (
    <Box
      bg="var(--jurnal-color-table-header)"
      px="lg"
      py="sm"
      style={{ borderBottom: '1px solid var(--mantine-color-gray-2)' }}
    >
      <Group gap="sm" wrap="wrap">
        <TextInput
          placeholder={t('tax.search')}
          leftSection={<IconSearch size={16} />}
          value={search}
          onChange={(event) => onSearchChange(event.currentTarget.value)}
          w={{ base: '100%', sm: 320 }}
          radius="md"
        />
        <Select
          aria-label={t('listFilter.account')}
          data={[
            { value: 'all', label: t('listFilter.all') },
            { value: 'mapped', label: t('listFilter.mapped') },
            { value: 'unmapped', label: t('listFilter.unmapped') },
          ]}
          value={accountFilter}
          onChange={(value) => onAccountFilterChange(value ?? 'all')}
          w={{ base: '100%', sm: 190 }}
          allowDeselect={false}
        />
      </Group>
    </Box>
  );
}

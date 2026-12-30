import { ActionIcon, Group, MultiSelect, TextInput } from '@mantine/core';
import { IconSearch, IconTag, IconX } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { ProductTag } from '@/module/products/domain/product';

type ProductListToolbarProps = {
  search: string;
  onSearchChange: (value: string) => void;
  onSearchClear: () => void;
  tagOptions: ProductTag[];
  selectedTags: string[];
  onTagsChange: (ids: string[]) => void;
};

export function ProductListToolbar({
  search,
  onSearchChange,
  onSearchClear,
  tagOptions,
  selectedTags,
  onTagsChange,
}: Readonly<ProductListToolbarProps>) {
  const { t } = useTranslation('products');
  const noTags = tagOptions.length === 0;
  const emptyPlaceholder = noTags ? t('list.noTagsYet') : t('list.allTags');
  return (
    <Group gap="sm" wrap="wrap" align="flex-start">
      <TextInput
        placeholder={t('list.searchPlaceholder')}
        aria-label={t('list.searchPlaceholder')}
        leftSection={<IconSearch size={16} />}
        rightSection={
          search ? (
            <ActionIcon
              size="xs"
              variant="subtle"
              color="gray"
              onClick={onSearchClear}
              aria-label={t('list.clearSearch')}
            >
              <IconX size={12} />
            </ActionIcon>
          ) : null
        }
        value={search}
        onChange={(event) => onSearchChange(event.currentTarget.value)}
        w={{ base: '100%', sm: 320 }}
      />
      <MultiSelect
        aria-label={t('list.tagFilter')}
        placeholder={selectedTags.length ? '' : emptyPlaceholder}
        data={tagOptions.map((tag) => ({ value: tag.id, label: tag.name }))}
        value={selectedTags}
        onChange={onTagsChange}
        disabled={noTags}
        leftSection={<IconTag size={16} />}
        w={{ base: '100%', sm: 360 }}
        searchable
        clearable
      />
    </Group>
  );
}

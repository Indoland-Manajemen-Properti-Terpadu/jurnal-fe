import { useState } from 'react';
import {
  ActionIcon,
  CheckIcon,
  Combobox,
  Group,
  Pill,
  PillsInput,
  ScrollArea,
  TextInput,
  useCombobox,
} from '@mantine/core';
import { IconPlus, IconTag } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import {
  cleanTagNames,
  isValidTagName,
  MAX_TAG_LENGTH,
} from '@/module/products/domain/productTags';
import type { ProductFormApi } from '@/module/products/presentation/hooks/useProductForm';
import {
  useCreateTagOption,
  useTagOptions,
} from '@/module/products/presentation/hooks/useProductQueries';

const sameName = (a: string, b: string) => a.toLocaleLowerCase() === b.toLocaleLowerCase();

export function ProductTagField({ form }: Readonly<{ form: ProductFormApi }>) {
  const { t } = useTranslation('products');
  const { data: known = [] } = useTagOptions();
  const createTag = useCreateTagOption();
  const combobox = useCombobox({ onDropdownClose: () => combobox.resetSelectedOption() });
  const [search, setSearch] = useState('');
  const [newName, setNewName] = useState('');
  const value = form.values.tags;

  const setTags = (names: string[]) => form.setFieldValue('tags', cleanTagNames(names, known));
  const remove = (name: string) => setTags(value.filter((item) => !sameName(item, name)));
  const toggle = (name: string) => {
    setSearch('');
    if (value.some((item) => sameName(item, name))) remove(name);
    else setTags([...value, name]);
  };
  /** A typed name is added, never removed, even when it is already picked. */
  const addTyped = (text: string) => {
    if (text.trim()) setTags([...value, text]);
  };
  /**
   * A confirmed name (Enter, comma, the add button) also goes to the tag list right away. Text
   * merely left in the field does not, so a half-typed word never becomes a company-wide tag.
   */
  const confirmTyped = (text: string) => {
    addTyped(text);
    cleanTagNames([text], known)
      .filter((name) => !known.some((tag) => sameName(tag.name, name)))
      .forEach((name) => createTag.mutate(name));
  };
  const addNew = () => {
    confirmTyped(newName);
    setNewName('');
  };

  // A saved name the product service would refuse (comma, too long) is not offered.
  const query = search.trim().toLocaleLowerCase();
  const options = known
    .map((tag) => tag.name)
    .filter((name) => isValidTagName(name) && name.toLocaleLowerCase().includes(query));

  return (
    <Combobox store={combobox} onOptionSubmit={toggle}>
      <Combobox.DropdownTarget>
        <PillsInput
          label={t('form.tags')}
          description={t('form.tagsHelp')}
          leftSection={<IconTag size={16} />}
          size="sm"
          onClick={() => combobox.openDropdown()}
        >
          <Pill.Group>
            {value.map((name) => (
              <Pill key={name} withRemoveButton onRemove={() => remove(name)}>
                {name}
              </Pill>
            ))}
            <Combobox.EventsTarget>
              <PillsInput.Field
                value={search}
                maxLength={MAX_TAG_LENGTH}
                placeholder={value.length ? t('form.tagsAdd') : t('form.tagsPlaceholder')}
                onFocus={() => combobox.openDropdown()}
                onBlur={(event) => {
                  addTyped(search);
                  setSearch('');
                  // Tabbing away closes the list; moving into its own new-tag box does not.
                  const next = event.relatedTarget;
                  if (next && !next.closest('[data-tag-list]')) combobox.closeDropdown();
                }}
                onChange={(event) => {
                  const text = event.currentTarget.value;
                  combobox.openDropdown();
                  // A comma closes a name.
                  if (text.includes(',')) {
                    confirmTyped(text);
                    setSearch('');
                  } else setSearch(text);
                }}
                onKeyDown={(event) => {
                  // Enter adds a tag; it must never save the whole product.
                  if (event.key === 'Enter') {
                    event.preventDefault();
                    confirmTyped(search);
                    setSearch('');
                  } else if (event.key === 'Backspace' && !search && value.length) {
                    event.preventDefault();
                    remove(value[value.length - 1]);
                  }
                }}
              />
            </Combobox.EventsTarget>
          </Pill.Group>
        </PillsInput>
      </Combobox.DropdownTarget>

      <Combobox.Dropdown data-tag-list>
        <Combobox.Options>
          <ScrollArea.Autosize mah={200} type="scroll">
            {options.map((name) => {
              const picked = value.some((item) => sameName(item, name));
              return (
                <Combobox.Option value={name} key={name} active={picked}>
                  <Group gap="sm">
                    {picked && <CheckIcon size={12} />}
                    <span>{name}</span>
                  </Group>
                </Combobox.Option>
              );
            })}
            {options.length === 0 && <Combobox.Empty>{t('form.tagsNone')}</Combobox.Empty>}
          </ScrollArea.Autosize>
        </Combobox.Options>

        <Combobox.Footer>
          <Group gap="xs" wrap="nowrap">
            <TextInput
              aria-label={t('form.tagsNew')}
              placeholder={t('form.tagsNew')}
              value={newName}
              maxLength={MAX_TAG_LENGTH}
              onChange={(event) => setNewName(event.currentTarget.value)}
              onKeyDown={(event) => {
                event.stopPropagation();
                if (event.key === 'Enter') {
                  event.preventDefault();
                  addNew();
                }
              }}
              // Without this the list's own handler cancels the press and focus never moves here.
              onMouseDown={(event) => event.stopPropagation()}
              data-combobox-ignore
              size="xs"
              style={{ flex: 1 }}
            />
            <ActionIcon
              variant="light"
              color="primary"
              aria-label={t('form.tagsNew')}
              disabled={!newName.trim()}
              onClick={addNew}
              onMouseDown={(event) => event.stopPropagation()}
              data-combobox-ignore
            >
              <IconPlus size={16} />
            </ActionIcon>
          </Group>
        </Combobox.Footer>
      </Combobox.Dropdown>
    </Combobox>
  );
}

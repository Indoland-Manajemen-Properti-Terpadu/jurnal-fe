import React from 'react';
import { ActionIcon, Checkbox, Grid, Select, TextInput, Tooltip } from '@mantine/core';
import { IconChevronDown, IconTrash } from '@tabler/icons-react';
import { DotsSixVerticalIcon } from '@phosphor-icons/react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { NumberInput } from '@/components/NumberInput/NumberInput';
import { useTranslation } from '@/i18n';
import { themeColors } from '@/theme';
import type { DraftLine } from '../../domain/journalEntry';
import { MAX_JOURNAL_AMOUNT } from '../../domain/journalRules';
import type { DraftField } from '../store/useTransactionStore';

export interface AccountOption {
  equity?: boolean;
  reserveIncome?: boolean;
  value: string;
  label: string;
}

interface JournalLineRowProps {
  item: DraftLine;
  index: number;
  rowCount: number;
  minimumTransaction: number;
  accountOptions: AccountOption[];
  updateTransaction: (index: number, field: DraftField, value: string | number | boolean) => void;
  removeTransaction: (index: number) => void;
}

/**
 * One sortable row of the journal form. I2: a row holds one side only, so the input of the
 * opposite side is disabled while one side has an amount.
 */
const JournalLineRow = ({
  item,
  index,
  rowCount,
  minimumTransaction,
  accountOptions,
  updateTransaction,
  removeTransaction,
}: JournalLineRowProps) => {
  const { t } = useTranslation('journalEntries');
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: item.key,
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
    zIndex: isDragging ? 100 : 1,
    position: 'relative' as const,
    boxShadow: isDragging
      ? '0 6px 16px color-mix(in srgb, var(--mantine-color-black) 12%, transparent)'
      : 'none',
    opacity: isDragging ? 0.9 : 1,
  };

  const reserveIncome = accountOptions.find(
    (option) => option.value === item.account
  )?.reserveIncome;
  const equity = accountOptions.find((option) => option.value === item.account)?.equity;
  const isDebitFilled = item.debit > 0;
  const isCreditFilled = item.credit > 0;

  const amountInput = (side: 'debit' | 'credit') => {
    const filled = side === 'debit' ? isDebitFilled : isCreditFilled;
    const otherFilled = side === 'debit' ? isCreditFilled : isDebitFilled;
    return (
      <NumberInput
        key={side}
        hideControls
        placeholder="0"
        prefix="Rp "
        thousandSeparator="."
        decimalSeparator=","
        min={0}
        max={MAX_JOURNAL_AMOUNT}
        clampBehavior="strict"
        allowNegative={false}
        value={item[side] === 0 ? '' : item[side]}
        onChange={(value) => updateTransaction(index, side, value)}
        disabled={otherFilled}
        styles={{
          input: {
            height: 38,
            fontSize: 'var(--jurnal-text-sm)',
            fontWeight: filled ? 600 : 400,
            backgroundColor: otherFilled ? 'var(--mantine-color-gray-1)' : 'white',
            fontVariantNumeric: 'tabular-nums',
            textAlign: 'right',
          },
        }}
      />
    );
  };

  return (
    <Grid
      ref={setNodeRef}
      columns={24}
      bg="white"
      gutter="sm"
      align="center"
      px="xs"
      py="xs"
      style={{
        ...style,
        borderRadius: 8,
        border: `1px solid ${isDragging ? themeColors.primary[5] : themeColors.slate[2]}`,
        backgroundColor: isDragging ? 'var(--mantine-color-primary-0)' : 'white',
        transition: 'border-color 0.15s ease, box-shadow 0.15s ease',
      }}
    >
      <Grid.Col span={1} ta="center">
        <Tooltip label={t('editor.dragTooltip')} position="top">
          <ActionIcon
            variant="subtle"
            color="gray"
            aria-label={t('editor.dragLabel')}
            {...attributes}
            {...listeners}
            style={{ cursor: 'grab' }}
          >
            <DotsSixVerticalIcon size={20} color={themeColors.slate[5]} weight="bold" />
          </ActionIcon>
        </Tooltip>
      </Grid.Col>

      <Grid.Col span={6}>
        <Select
          key="accounts"
          placeholder={t('editor.accountPlaceholder')}
          data={accountOptions}
          value={item.account}
          searchable
          clearable
          onChange={(value) => {
            updateTransaction(index, 'account', value || '');
            if (item.equityMovement) updateTransaction(index, 'equityMovement', '');
            if (item.isRestricted) updateTransaction(index, 'isRestricted', false);
          }}
          rightSection={<IconChevronDown size={14} />}
          comboboxProps={{ width: 450, position: 'bottom-start' }}
          styles={{ input: { height: 38, fontSize: 'var(--jurnal-text-sm)' } }}
        />
      </Grid.Col>

      <Grid.Col span={6}>
        <TextInput
          placeholder={t('editor.descriptionPlaceholder')}
          value={item.description}
          onChange={(e) => updateTransaction(index, 'description', e.target.value)}
          styles={{ input: { height: 38, fontSize: 'var(--jurnal-text-sm)' } }}
        />
        {equity && (
          <Select
            mt="xs"
            size="xs"
            aria-label={t('editor.equityMovement')}
            placeholder={t('editor.unclassifiedEquity')}
            clearable
            value={item.equityMovement || null}
            data={[
              { value: 'capital_contribution', label: t('editor.capitalContribution') },
              { value: 'owner_distribution', label: t('editor.ownerDistribution') },
            ]}
            onChange={(value) => updateTransaction(index, 'equityMovement', value || '')}
          />
        )}
        <Checkbox
          mt="xs"
          size="xs"
          label={t('editor.restrictedFund')}
          disabled={reserveIncome}
          checked={reserveIncome || Boolean(item.isRestricted)}
          onChange={(event) =>
            updateTransaction(index, 'isRestricted', event.currentTarget.checked)
          }
        />
      </Grid.Col>

      <Grid.Col span={5}>{amountInput('debit')}</Grid.Col>
      <Grid.Col span={5}>{amountInput('credit')}</Grid.Col>

      <Grid.Col span={1} ta="center">
        <Tooltip label={t('editor.removeTooltip')}>
          <ActionIcon
            disabled={rowCount <= minimumTransaction}
            variant="subtle"
            color="gray"
            aria-label={t('editor.removeTooltip')}
            onClick={() => removeTransaction(index)}
          >
            <IconTrash size={16} />
          </ActionIcon>
        </Tooltip>
      </Grid.Col>
    </Grid>
  );
};

export default JournalLineRow;

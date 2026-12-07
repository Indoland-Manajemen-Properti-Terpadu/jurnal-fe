import {
  Button,
  Group,
  Paper,
  Stack,
  Text,
  TextInput,
  Textarea,
  ThemeIcon,
  Title,
} from '@mantine/core';
import { IconArrowLeft, IconDeviceFloppy, IconEdit, IconSend } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { BudgetAccount, BudgetLine } from '../../domain/budget';
import { amountUnits } from '../../domain/budgetDraft';
import { BudgetEditorGrid } from './BudgetEditorGrid';
import styles from './BudgetEditor.module.css';

export type BudgetEditorProps = {
  year: number;
  exists: boolean;
  name: string;
  setName: (value: string) => void;
  note: string;
  setNote: (value: string) => void;
  incomeTotal: number;
  expenseTotal: number;
  money: (value: number) => string;
  precision: number;
  lineGroups: BudgetLine[][];
  approvedLines: BudgetLine[];
  approvedRevision: number | null;
  addAccount: (account: string) => void;
  hasPrevious: boolean;
  fillFromPrevious: (source: 'budget' | 'actual') => void;
  fillFromActual: () => void;
  fillingActual: boolean;
  restoreApproved: () => void;
  accounts: BudgetAccount[];
  changeAnnual: (groupIndex: number, value: number) => void;
  applyAccountAction: (
    groupIndex: number,
    action: 'spread' | 'copyJanuary' | 'increase5' | 'increase10' | 'decrease5' | 'restore'
  ) => void;
  months: { value: string; label: string }[];
  changeLine: (index: number, patch: Partial<BudgetLine>) => void;
  monthLabel: (month: number) => string;
  removeAccount: (groupIndex: number) => void;
  savePending: boolean;
  onSubmit: () => void;
  onSubmitApproval: () => void;
  requiresRevisionReason: boolean;
  onCancel: () => void;
};
export function BudgetEditor(props: BudgetEditorProps) {
  const { t } = useTranslation('budgeting');
  const {
    year,
    exists,
    name,
    setName,
    note,
    setNote,
    incomeTotal,
    expenseTotal,
    money,
    precision,
    savePending,
    onSubmit,
    onSubmitApproval,
    requiresRevisionReason,
    onCancel,
  } = props;
  return (
    <Stack gap="lg">
      <Button
        variant="subtle"
        color="dark"
        leftSection={<IconArrowLeft size={16} />}
        onClick={onCancel}
        w="fit-content"
      >
        {t('backToBudget')}
      </Button>
      <Paper withBorder radius="lg" p="lg">
        <Stack gap="md">
          <Group align="flex-start" wrap="nowrap">
            <ThemeIcon size={40} radius="md" color="primary">
              <IconEdit size={20} />
            </ThemeIcon>
            <div>
              <Title order={3} fz="lg">
                {exists ? t('edit') : `${t('new')} ${year}`}
              </Title>
              <Text size="sm" c="dimmed">
                {t('editorHelp')}
              </Text>
            </div>
          </Group>
          <Group>
            <Button
              variant="default"
              leftSection={<IconDeviceFloppy size={16} />}
              loading={savePending}
              disabled={requiresRevisionReason && !note.trim()}
              onClick={onSubmit}
            >
              {t('saveDraft')}
            </Button>
            <Button
              leftSection={<IconSend size={16} />}
              loading={savePending}
              disabled={requiresRevisionReason && !note.trim()}
              onClick={onSubmitApproval}
            >
              {t('submitApproval')}
            </Button>
          </Group>
        </Stack>
      </Paper>
      <Paper withBorder radius="lg" p="lg">
        <Stack gap="md">
          <TextInput
            label={t('name')}
            placeholder={`Anggaran ${year}`}
            value={name}
            onChange={(event) => setName(event.currentTarget.value)}
            required
          />
          <Text size="xs" c="dimmed" mt={-8}>
            {t('nameHelp')}
          </Text>
          <Textarea
            label={t('note')}
            placeholder={t('notePlaceholder')}
            value={note}
            onChange={(event) => setNote(event.currentTarget.value)}
          />
          <Text size="xs" c="dimmed" mt={-8}>
            {t('noteHelp')}
          </Text>
        </Stack>
      </Paper>
      <Paper withBorder radius="lg" className={styles.summary}>
        <div className={styles.summaryRow}>
          <Text size="sm">{t('incomeYear')}</Text>
          <Text fw={700}>{money(incomeTotal)}</Text>
        </div>
        <div className={styles.summaryRow}>
          <Text size="sm">{t('expenseYear')}</Text>
          <Text fw={700}>{money(expenseTotal)}</Text>
        </div>
        <div className={`${styles.summaryRow} ${styles.profitRow}`}>
          <Text size="sm">{t('profitYear')}</Text>
          <Text fw={700}>
            {money(
              (amountUnits(incomeTotal, precision) - amountUnits(expenseTotal, precision)) /
                10 ** precision
            )}
          </Text>
        </div>
      </Paper>
      <BudgetEditorGrid {...props} />
    </Stack>
  );
}

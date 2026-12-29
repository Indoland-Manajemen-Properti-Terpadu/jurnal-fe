import { Button, Paper, Stack, Text, TextInput, Textarea } from '@mantine/core';
import {
  IconArrowLeft,
  IconDeviceFloppy,
  IconEdit,
  IconSend,
  IconUpload,
} from '@tabler/icons-react';
import { useState } from 'react';
import { ModuleHeader } from '@/components/ModuleHeader/ModuleHeader';
import { useTranslation } from '@/i18n';
import type { BudgetAccount, BudgetLine } from '../../domain/budget';
import { amountUnits } from '../../domain/budgetDraft';
import { BudgetEditorGrid } from './BudgetEditorGrid';
import { BudgetImportModal } from './BudgetImportModal';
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
  canImport: boolean;
  revision: number;
  lines: BudgetLine[];
  onImport: (lines: BudgetLine[]) => void;
};
export function BudgetEditor(props: BudgetEditorProps) {
  const { t } = useTranslation('budgeting');
  const [importOpen, setImportOpen] = useState(false);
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
      <ModuleHeader
        icon={IconEdit}
        title={exists ? t('edit') : `${t('new')} ${year}`}
        description={t('editorHelp')}
        actions={
          <>
            {props.canImport && (
              <Button
                variant="default"
                leftSection={<IconUpload size={16} />}
                onClick={() => setImportOpen(true)}
              >
                {t('importFromExcel')}
              </Button>
            )}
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
          </>
        }
      />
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
      <Paper withBorder radius="lg" p={0} className={styles.summary}>
        <div className={styles.summaryRow}>
          <Text size="sm" fw={600}>
            {t('incomeYear')}
          </Text>
          <Text fw={700} fz="xl">
            {money(incomeTotal)}
          </Text>
        </div>
        <div className={styles.summaryRow}>
          <Text size="sm" fw={600}>
            {t('expenseYear')}
          </Text>
          <Text fw={700} fz="xl">
            {money(expenseTotal)}
          </Text>
        </div>
        <div className={`${styles.summaryRow} ${styles.profitRow}`}>
          <Text size="sm" fw={600}>
            {t('profitYear')}
          </Text>
          <Text fw={700} fz="xl">
            {money(
              (amountUnits(incomeTotal, precision) - amountUnits(expenseTotal, precision)) /
                10 ** precision
            )}
          </Text>
        </div>
      </Paper>
      <BudgetEditorGrid {...props} />
      {props.canImport && (
        <BudgetImportModal
          opened={importOpen}
          onClose={() => setImportOpen(false)}
          onApply={props.onImport}
          year={year}
          revision={props.revision}
          lines={props.lines}
          accounts={props.accounts}
        />
      )}
    </Stack>
  );
}

import { Button, Group, Paper, Stack, Text, Textarea } from '@mantine/core';
import { IconCheck } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { Expense } from '@/module/costs/domain/expense';
import ExpenseInfoCard from './ExpenseInfoCard';

interface ExpenseApprovalPanelProps {
  expense: Expense;
  canDecide: boolean;
  canUpdateApproval: boolean;
  note: string;
  saving: boolean;
  onNoteChange: (value: string) => void;
  onApprove: () => void;
  onReject: () => void;
}

export default function ExpenseApprovalPanel({
  expense,
  canDecide,
  canUpdateApproval,
  note,
  saving,
  onNoteChange,
  onApprove,
  onReject,
}: ExpenseApprovalPanelProps) {
  const { t } = useTranslation('costs');

  return (
    <ExpenseInfoCard title={t('detail.approval')} icon={IconCheck}>
      <Stack gap="sm">
        {expense.pendingApprovers.map((level) => (
          <Paper key={`${level.level}-${level.name}`} withBorder radius="md" p="sm">
            <Text fw={600} size="sm">
              {level.name}
            </Text>
            <Text size="xs" c="dimmed">
              {level.roles.map((role) => `${role.name}${role.approved ? ' ✓' : ''}`).join(' · ')}
            </Text>
          </Paper>
        ))}
        {canDecide && canUpdateApproval && (
          <>
            <Textarea
              label={t('detail.approvalNote')}
              value={note}
              onChange={(event) => onNoteChange(event.currentTarget.value)}
              minRows={2}
            />
            <Group justify="flex-end">
              <Button color="red" variant="light" onClick={onReject}>
                {t('detail.reject')}
              </Button>
              <Button loading={saving} onClick={onApprove}>
                {t('detail.approve')}
              </Button>
            </Group>
          </>
        )}
      </Stack>
    </ExpenseInfoCard>
  );
}

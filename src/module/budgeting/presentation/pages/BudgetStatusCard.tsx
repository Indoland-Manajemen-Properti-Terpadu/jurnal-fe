import { Alert, Badge, Button, Group, Paper, Stack, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { Budget } from '../../domain/budget';

type Props = {
  budget: Budget;
  year: number;
  approvedDateLabel: string | null;
  update: boolean;
  actionPending: boolean;
  onEdit: () => void;
  onSubmit: () => void;
  onApprove: () => void;
  onReject: () => void;
};

export function BudgetStatusCard({
  budget,
  year,
  approvedDateLabel,
  update,
  actionPending,
  onEdit,
  onSubmit,
  onApprove,
  onReject,
}: Props) {
  const { t } = useTranslation('budgeting');
  const editableDraft = update && budget.canEdit && ['DRAFT', 'REJECTED'].includes(budget.status);
  return (
    <Paper withBorder radius="lg" p="lg">
      <Stack gap="sm">
        <Group justify="space-between">
          <div>
            <Text fw={700} size="lg">
              {budget.status === 'APPROVED' ? t('budgetForYear', { year }) : budget.name}
            </Text>
            {budget.status === 'APPROVED' && (
              <Text size="sm" c="dimmed">
                {approvedDateLabel
                  ? t('effectiveVersion', { date: approvedDateLabel })
                  : t('effectiveVersionNoDate')}
              </Text>
            )}
          </div>
          {budget.status === 'APPROVED' ? (
            <Group gap="xs">
              <Badge color="teal">{t('effective')}</Badge>
              <Badge variant="light">
                {t('version', { revision: budget.approvedVersion?.revision ?? budget.revision })}
              </Badge>
            </Group>
          ) : (
            <Badge color={budget.status === 'PENDING_APPROVAL' ? 'blue' : 'orange'}>
              {t(
                budget.status === 'PENDING_APPROVAL'
                  ? 'pendingStatus'
                  : budget.status === 'REJECTED'
                    ? 'rejectedStatus'
                    : 'draftStatus'
              )}
            </Badge>
          )}
        </Group>
        {budget.status === 'APPROVED' && (
          <Text size="sm" ta="right" c="dimmed">
            {t('expenseWarning')}
          </Text>
        )}
        {budget.rejectionReason && <Alert color="red">{budget.rejectionReason}</Alert>}
        {budget.pendingApprovers.map((level) => (
          <Text key={level.level} size="sm">
            {t('waitingFor')} {level.name}
          </Text>
        ))}
        <Group>
          {editableDraft && (
            <Button variant="default" onClick={onEdit}>
              {t('edit')}
            </Button>
          )}
          {editableDraft && (
            <Button
              loading={actionPending}
              disabled={
                !budget.lines.some((line) => line.amount > 0) ||
                (!!budget.approvedVersion && !budget.note.trim())
              }
              onClick={onSubmit}
            >
              {t('submitApproval')}
            </Button>
          )}
          {budget.canDecide && (
            <>
              <Button loading={actionPending} onClick={onApprove}>
                {t('approve')}
              </Button>
              <Button variant="default" color="red" onClick={onReject}>
                {t('reject')}
              </Button>
            </>
          )}
        </Group>
      </Stack>
    </Paper>
  );
}

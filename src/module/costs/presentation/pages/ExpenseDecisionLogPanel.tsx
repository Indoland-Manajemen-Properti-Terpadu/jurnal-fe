import { Badge, Group, Stack, Text, ThemeIcon } from '@mantine/core';
import {
  IconCircleCheck,
  IconCircleX,
  IconClockHour4,
  IconHistory,
  IconRotateClockwise,
} from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import type { Expense, ExpenseLogEntry, ExpenseStage } from '@/module/costs/domain/expense';
import type { ApprovalLevel } from '@/module/settings';
import { formatExpenseDateTime } from '@/module/costs/presentation/format';
import ExpenseInfoCard from './ExpenseInfoCard';

type StepState = 'complete' | 'current' | 'queued' | 'returned' | 'rejected' | 'cancelled';
const DECISION_HISTORY_ACTIONS = new Set([
  'SUBMITTED',
  'RESUBMITTED',
  'VERIFIED',
  'POSTED',
  'APPROVED',
  'RETURNED',
  'REJECTED',
  'CANCELLED',
]);

export default function ExpenseDecisionLogPanel({
  expense,
  approvalLevels = [],
}: Readonly<{ expense: Expense; approvalLevels?: ApprovalLevel[] }>) {
  const { t, currentLanguage } = useTranslation('costs');
  const isVerificationApprovalPending =
    expense.expenseStage === 'PENDING_VERIFICATION' && expense.approvalPlan.length > 0;
  const approvalFlowVisible =
    expense.expenseStage === 'PENDING_APPROVAL' ||
    expense.expenseLog.some((entry) => ['APPROVED', 'REJECTED'].includes(entry.action));
  const levels = approvalFlowVisible
    ? expense.approvalPlan.length
      ? expense.approvalPlan
      : approvalLevels
    : [];
  const approvedCount = expense.expenseLog.filter((entry) => entry.action === 'APPROVED').length;
  const currentLevel = Math.max(expense.approvalStage ?? 0, approvedCount);
  const historyRoles = resolveHistoryRoles(expense.expenseLog, levels);
  const historicalVerifierRoles = [
    ...new Set(
      expense.expenseLog.flatMap((entry) => {
        if (!['VERIFIED', 'RETURNED'].includes(entry.action)) return [];
        if (entry.roleName?.trim()) return [entry.roleName.trim()];
        return entry.by?.roles ?? [];
      })
    ),
  ];
  const historicalVerifierName = historicalVerifierRoles.join(' / ');
  const verificationLabel = historicalVerifierName
    ? t('detail.verificationStep', { name: historicalVerifierName })
    : t('detail.verification');
  const verificationLevels = expense.approvalPlan.map((level, index) => ({
    ...level,
    verifierName:
      level.roles
        .map((role) => role.name)
        .filter(Boolean)
        .join(' / ') ||
      level.name ||
      t('detail.approvalLevel', { count: index + 1 }),
  }));
  const decisionHistory = expense.expenseLog
    .map((entry, index) => ({ entry, index }))
    .filter(({ entry }) => DECISION_HISTORY_ACTIONS.has(entry.action))
    .reverse();
  const sequence = [
    ...(isVerificationApprovalPending
      ? verificationLevels.map((level) =>
          t('detail.sequenceVerificationRole', { name: level.verifierName })
        )
      : [
          historicalVerifierName
            ? t('detail.sequenceVerificationRole', { name: historicalVerifierName })
            : t('detail.sequenceVerification'),
        ]),
    ...levels.map((level, index) =>
      t('detail.sequenceApproval', {
        name:
          level.name ||
          level.roles
            .map((role) => role.name)
            .filter(Boolean)
            .join(', ') ||
          t('detail.approvalLevel', { count: index + 1 }),
      })
    ),
  ].join(' → ');
  const sequenceDescription = `${t('detail.sequenceLabel')} ${sequence}`;

  return (
    <ExpenseInfoCard
      title={t('detail.decisionLog')}
      description={sequenceDescription}
      icon={IconHistory}
    >
      <Stack gap="md">
        <Stack gap="xs">
          {isVerificationApprovalPending ? (
            verificationLevels.map((level, index) => (
              <DecisionStep
                key={`verification-${level.name}-${index}`}
                label={t('detail.verificationStep', { name: level.verifierName })}
                state={verificationApprovalState(index, expense.approvalStage ?? 0)}
              />
            ))
          ) : (
            <DecisionStep
              label={verificationLabel}
              state={verificationState(expense.expenseStage, expense.expenseLog)}
            />
          )}
          {levels.map((level, index) => (
            <DecisionStep
              key={`${level.name}-${index}`}
              label={t('detail.approvalStep', {
                name:
                  level.name ||
                  level.roles
                    .map((role) => role.name)
                    .filter(Boolean)
                    .join(', ') ||
                  t('detail.approvalLevel', { count: index + 1 }),
              })}
              state={approvalState(
                expense.expenseStage,
                index,
                currentLevel,
                approvedCount,
                levels.length
              )}
            />
          ))}
          {levels.length === 0 && expense.expenseStage === 'PENDING_APPROVAL' && (
            <Text size="xs" c="dimmed">
              {t('detail.approvalPlanUnavailable')}
            </Text>
          )}
        </Stack>

        <Stack gap="xs">
          <Text size="sm" fw={700}>
            {t('detail.history')}
          </Text>
          {decisionHistory.length === 0 ? (
            <Text size="sm" c="dimmed">
              {t('detail.decisionLogEmpty')}
            </Text>
          ) : (
            decisionHistory.map(({ entry, index }) => {
              const actor = entry.by?.name;
              const historyActionKey = `detail.historyActions.${entry.action}`;
              const action = actor
                ? t(historyActionKey, {
                    name: actor,
                    defaultValue: `${t(`detail.logActions.${entry.action}`, {
                      defaultValue: entry.action.replaceAll('_', ' '),
                    })} · ${actor}`,
                  })
                : t(`detail.logActions.${entry.action}`, {
                    defaultValue: entry.action.replaceAll('_', ' '),
                  });
              const role = entry.roleName || historyRoles.get(index);
              const actorPosition = entry.by?.position;
              const actorRoles = entry.by?.roles ?? [];
              const actorRoleLabel = actorRoles.join(', ');
              const roleLabel =
                role && actorPosition && role !== actorPosition
                  ? `${role} (${actorPosition})`
                  : role && actorRoleLabel && !actorRoles.includes(role)
                    ? `${role} (${actorRoleLabel})`
                    : role || actorPosition || actorRoleLabel;

              return (
                <Group
                  key={`${entry.action}-${entry.at}-${index}`}
                  align="flex-start"
                  gap="sm"
                  wrap="nowrap"
                >
                  <ThemeIcon
                    size={24}
                    radius="xl"
                    variant="light"
                    color={actionColor(entry.action)}
                  >
                    {actionIcon(entry.action)}
                  </ThemeIcon>
                  <Stack gap={2} style={{ minWidth: 0 }}>
                    <Text size="sm" fw={600}>
                      {action}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {[roleLabel, formatExpenseDateTime(entry.at, currentLanguage)]
                        .filter(Boolean)
                        .join(' · ')}
                    </Text>
                    {entry.note && <Text size="sm">{entry.note}</Text>}
                  </Stack>
                </Group>
              );
            })
          )}
        </Stack>
      </Stack>
    </ExpenseInfoCard>
  );
}

function DecisionStep({ label, state }: Readonly<{ label: string; state: StepState }>) {
  const { t } = useTranslation('costs');
  const colors: Record<StepState, string> = {
    complete: 'green',
    current: 'orange',
    queued: 'gray',
    returned: 'orange',
    rejected: 'red',
    cancelled: 'gray',
  };
  const statusKeys: Record<StepState, string> = {
    complete: 'approvalComplete',
    current: 'approvalCurrent',
    queued: 'approvalQueued',
    returned: 'approvalReturned',
    rejected: 'approvalRejected',
    cancelled: 'approvalCancelled',
  };

  return (
    <Group justify="space-between" align="center" gap="xs" wrap="nowrap">
      <Group gap="xs" wrap="nowrap" style={{ minWidth: 0 }}>
        <ThemeIcon
          size={22}
          radius="xl"
          variant={state === 'complete' ? 'filled' : 'light'}
          color={colors[state]}
          style={{ flexShrink: 0 }}
        >
          {stepIcon(state)}
        </ThemeIcon>
        <Text size="xs" fw={600}>
          {label}
        </Text>
      </Group>
      <Badge color={colors[state]} variant="light" size="sm" style={{ flexShrink: 0 }}>
        {t(`detail.${statusKeys[state]}`)}
      </Badge>
    </Group>
  );
}

function verificationState(stage: ExpenseStage, log: Expense['expenseLog']): StepState {
  if (stage === 'RETURNED') return 'returned';
  if (stage === 'PENDING_VERIFICATION') return 'current';
  if (stage === 'DRAFT') return 'queued';
  if (stage === 'CANCELLED') return 'cancelled';
  if (
    log.some((entry) => entry.action === 'VERIFIED') ||
    ['PENDING_APPROVAL', 'REJECTED', 'POSTED'].includes(stage)
  ) {
    return 'complete';
  }
  return 'queued';
}

function verificationApprovalState(index: number, currentLevel: number): StepState {
  if (index < currentLevel) return 'complete';
  if (index === currentLevel) return 'current';
  return 'queued';
}

function approvalState(
  stage: ExpenseStage,
  index: number,
  currentLevel: number,
  approvedCount: number,
  levelCount: number
): StepState {
  if (stage === 'CANCELLED') return 'cancelled';
  if (stage === 'RETURNED' || stage === 'PENDING_VERIFICATION' || stage === 'DRAFT') {
    return 'queued';
  }
  if (stage === 'POSTED') return 'complete';
  if (index < approvedCount || index < currentLevel) return 'complete';
  if (stage === 'PENDING_APPROVAL') {
    return index === Math.min(currentLevel, levelCount - 1) ? 'current' : 'queued';
  }
  if (stage === 'REJECTED') {
    return index === Math.min(approvedCount, levelCount - 1) ? 'rejected' : 'queued';
  }
  return 'queued';
}

function resolveHistoryRoles(log: ExpenseLogEntry[], levels: ApprovalLevel[]) {
  const result = new Map<number, string>();
  let levelIndex = 0;
  let approvalsInLevel = 0;

  log.forEach((entry, index) => {
    if (entry.action === 'VERIFIED') return;
    if (
      entry.action === 'SUBMITTED' ||
      entry.action === 'RESUBMITTED' ||
      entry.action === 'DRAFT_SAVED'
    ) {
      return;
    }
    if (entry.action === 'RETURNED') return;
    if (entry.action === 'APPROVED') {
      const level = levels[levelIndex];
      if (level) {
        const configuredRole =
          level.mode === 'ALL' ? level.roles[approvalsInLevel]?.name : level.name;
        result.set(index, configuredRole || level.name || '');
        approvalsInLevel += 1;
        const approvalsRequired = level.mode === 'ALL' ? Math.max(level.roles.length, 1) : 1;
        if (approvalsInLevel >= approvalsRequired) {
          levelIndex += 1;
          approvalsInLevel = 0;
        }
      }
      return;
    }
    if (entry.action === 'REJECTED') result.set(index, levels[levelIndex]?.name || '');
  });

  return result;
}

function actionColor(action: string) {
  if (action === 'APPROVED' || action === 'VERIFIED' || action === 'POSTED') return 'green';
  if (action === 'RETURNED') return 'orange';
  if (action === 'REJECTED' || action === 'CANCELLED') return 'red';
  return 'gray';
}

function actionIcon(action: string) {
  if (action === 'APPROVED' || action === 'VERIFIED' || action === 'POSTED') {
    return <IconCircleCheck size={14} />;
  }
  if (action === 'RETURNED') return <IconRotateClockwise size={14} />;
  if (action === 'REJECTED' || action === 'CANCELLED') return <IconCircleX size={14} />;
  return <IconClockHour4 size={14} />;
}

function stepIcon(state: StepState) {
  if (state === 'complete') return <IconCircleCheck size={14} />;
  if (state === 'returned') return <IconRotateClockwise size={14} />;
  if (state === 'rejected' || state === 'cancelled') return <IconCircleX size={14} />;
  return <IconClockHour4 size={14} />;
}

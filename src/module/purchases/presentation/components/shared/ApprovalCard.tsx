import { Stack, Text } from '@mantine/core';
import { IconHistory } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import {
  type ActivityEntry,
  type ActivityKind,
  activityTone,
} from '@/module/purchases/domain/activityLog';
import { ApprovalPanel } from '@/module/purchases/presentation/components/shared/ApprovalPanel';
import { DecisionLogTimeline } from '@/module/purchases/presentation/components/shared/DecisionLogTimeline';
import { trailSteps } from '@/module/purchases/presentation/components/shared/ApprovalTrail';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import type { TimelineItem } from '@/module/purchases/presentation/components/shared/Timeline';
import { useActivity } from '@/module/purchases/presentation/hooks/usePurchaseQueries';
import { formatDay } from '@/module/purchases/presentation/components/shared/format';

type PanelProps = Omit<Parameters<typeof ApprovalPanel>[0], 'bare' | 'actionsOnly'>;

/**
 * The approval of a document as one list: what already happened (sent, approved, rejected, with
 * who and when), then the approvals still ahead, then the buttons when it is your turn.
 */
export const ApprovalCard = ({
  kind,
  id,
  ...panel
}: Readonly<PanelProps & { kind: ActivityKind; id: string }>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const activity = useActivity(kind, id);
  const serviceEntries = activity.data ?? [];
  const approvalEntries: ActivityEntry[] = panel.approval.entries.map((entry, index) => {
    const roleName = panel.approval.plan[entry.level]?.roles.find(
      (role) => role.id === entry.roleId
    )?.name;
    return {
      id: `approval-${entry.level}-${entry.roleId}-${entry.at}-${index}`,
      action: 'APPROVED',
      label: t('approval.log.approvedFallback', { role: roleName ?? '' }),
      step: entry.level + 1,
      totalSteps: panel.approval.plan.length,
      stageLabel: '',
      roleName: roleName ?? '',
      byName: '',
      at: entry.at,
      note: entry.note ?? '',
      text: '',
    };
  });
  if (
    serviceEntries.length === 0 &&
    panel.status === 'REJECTED' &&
    panel.approval.rejectionReason &&
    panel.approval.rejectedAt
  ) {
    approvalEntries.push({
      id: `rejected-${panel.approval.rejectedAt}`,
      action: 'REJECTED',
      label: t('approval.log.rejectedFallback'),
      step: null,
      totalSteps: null,
      stageLabel: '',
      roleName: '',
      byName: '',
      at: panel.approval.rejectedAt,
      note: panel.approval.rejectionReason,
      text: '',
    });
  }
  // Some services return approval entries on the document but do not expose an activity endpoint.
  const entries = serviceEntries.length > 0 ? serviceEntries : approvalEntries;
  // Steps still ahead matter only while the document waits; after a refusal the approval is over.
  const lastEntry = entries.at(-1);
  const lastTone = lastEntry ? activityTone(lastEntry.action) : undefined;
  const refused = lastTone === 'negative' || lastTone === 'warning';
  const waiting = !refused && panel.status === (panel.waitingStatus ?? 'PENDING_APPROVAL');
  const ahead = waiting
    ? trailSteps(panel.approval, panel.status).filter(
        (step) => step.state === 'waiting' || step.state === 'upcoming'
      )
    : [];

  const next: TimelineItem[] = ahead.map((step, index) => ({
    id: `ahead-${index}-${step.name}`,
    state: step.state === 'waiting' ? 'waiting' : 'upcoming',
    children: (
      <>
        <Text size="sm" fw={700} c={step.state === 'upcoming' ? 'dimmed' : undefined}>
          {step.name}
        </Text>
        <Text size="xs" c="dimmed">
          {t(`approval.trail.${step.state}`)}
        </Text>
      </>
    ),
  }));
  const trailFallback: TimelineItem[] =
    activity.isError && entries.length === 0
      ? trailSteps(panel.approval, panel.status).map((step, index, steps) => {
          const state =
            step.state === 'waiting'
              ? 'waiting'
              : step.state === 'upcoming'
                ? 'upcoming'
                : index === steps.length - 1
                  ? 'latest'
                  : 'done';
          const tone =
            step.state === 'approved'
              ? 'positive'
              : step.state === 'rejected'
                ? 'negative'
                : undefined;
          return {
            id: `plan-${index}-${step.name}`,
            state,
            tone,
            children: (
              <>
                <Text size="sm" fw={700} c={step.state === 'rejected' ? 'red.8' : undefined}>
                  {step.name}
                </Text>
                <Text size="xs" c={step.state === 'rejected' ? 'red.7' : 'dimmed'}>
                  {t(`approval.trail.${step.state}`, {
                    date: step.date ? formatDay(step.date.slice(0, 10), currentLanguage) : '',
                  })}
                </Text>
                {step.state === 'rejected' && panel.approval.rejectionReason && (
                  <Text size="sm" mt={2} c="red.7">
                    {panel.approval.rejectionReason}
                  </Text>
                )}
              </>
            ),
          };
        })
      : [];
  const followingItems = trailFallback.length > 0 ? trailFallback : next;

  return (
    <SectionCard
      icon={IconHistory}
      title={t('approval.log.title')}
      subtitle={t('approval.log.subtitle')}
    >
      <Stack gap="md">
        {!activity.isLoading || entries.length > 0 ? (
          <DecisionLogTimeline entries={entries} followingItems={followingItems} />
        ) : null}
        <ApprovalPanel {...panel} bare actionsOnly />
      </Stack>
    </SectionCard>
  );
};

import type { ActivityEntry } from '@/module/purchases/domain/activityLog';
import type { PriceChangeRequest } from '@/module/purchases/domain/purchasePriceChanges';

interface DecisionLabels {
  approved: string;
  rejected: string;
  stage: string;
}

/** Include decisions attached to a price change when the order activity log omits them. */
export const orderPriceChangeDecisionLog = (
  activityLog: ActivityEntry[],
  requests: PriceChangeRequest[],
  labels: DecisionLabels
): ActivityEntry[] => {
  const decisions: ActivityEntry[] = requests.flatMap((request) => [
    ...request.entries.map((entry) => ({
      id: `${request.id}-approve-${entry.level}-${entry.roleId}-${entry.at}`,
      action: 'APPROVE',
      label: labels.approved,
      step: request.plan.length > 0 ? entry.level + 1 : null,
      totalSteps: request.plan.length > 0 ? request.plan.length : null,
      stageLabel: labels.stage,
      roleName: entry.roleName || request.plan[entry.level]?.name || '',
      byName: '',
      at: entry.at,
      note: entry.note || '',
      text: '',
    })),
    ...(request.status === 'REJECTED'
      ? [
          {
            id: `${request.id}-reject`,
            action: 'REJECT',
            label: labels.rejected,
            step: null,
            totalSteps: null,
            stageLabel: labels.stage,
            roleName: '',
            byName: '',
            at: request.rejectedAt || request.submittedAt || request.createdAt || '',
            note: request.rejectionReason || '',
            text: '',
          },
        ]
      : []),
  ]);
  const unseen = decisions.filter(
    (decision) =>
      !activityLog.some(
        (entry) =>
          entry.at === decision.at &&
          entry.action.toUpperCase().startsWith(decision.action) &&
          (!decision.roleName || entry.roleName === decision.roleName)
      )
  );
  const timestamp = (entry: ActivityEntry) => {
    const parsed = Date.parse(entry.at);
    return Number.isNaN(parsed) ? Number.POSITIVE_INFINITY : parsed;
  };
  return [...activityLog, ...unseen].sort((a, b) => timestamp(a) - timestamp(b));
};

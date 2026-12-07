import type { Budget, BudgetApprovalEvent, BudgetLine } from './budget';
import { sumMoney } from './budgetDraft';

export type BudgetHistoryChange = { account: string; difference: number };
export type BudgetHistoryItem = {
  event: BudgetApprovalEvent;
  revision: number;
  isRevision: boolean;
  effective: boolean;
  finalApproval: boolean;
  changes?: { kind: 'approved' | 'submitted'; accounts: BudgetHistoryChange[] };
};

type Version = { lines: BudgetLine[]; approved: boolean };
type Cycle = { revision: number; events: BudgetApprovalEvent[] };

/** Moving a plan between months changes an account even when its annual delta is zero. */
function accountChanges(before: BudgetLine[], after: BudgetLine[]): BudgetHistoryChange[] {
  return [...new Set([...before, ...after].map((line) => line.account))].flatMap((account) => {
    const previous = before.filter((line) => line.account === account);
    const next = after.filter((line) => line.account === account);
    const changed = Array.from({ length: 12 }, (_, month) => month + 1).some(
      (month) =>
        sumMoney(previous.filter((line) => line.month === month).map((line) => line.amount)) !==
        sumMoney(next.filter((line) => line.month === month).map((line) => line.amount))
    );
    return changed
      ? [
          {
            account,
            difference: sumMoney([
              ...next.map((line) => line.amount),
              ...previous.map((line) => -line.amount),
            ]),
          },
        ]
      : [];
  });
}

/** Activity order is authoritative; each submission owns its notes, approvals and account changes. */
export function buildBudgetHistory(budget: Budget) {
  const versions = new Map<number, Version>();
  budget.history.forEach((entry) =>
    versions.set(entry.revision, { lines: entry.lines, approved: entry.wasApproved !== false })
  );
  if (budget.approvedVersion) {
    versions.set(budget.approvedVersion.revision, {
      lines: budget.approvedVersion.lines,
      approved: true,
    });
  }
  versions.set(budget.revision, { lines: budget.lines, approved: budget.status === 'APPROVED' });
  const effectiveRevision =
    budget.approvedVersion?.revision ??
    (budget.status === 'APPROVED' ? budget.revision : undefined);

  const cycles: Cycle[] = [];
  for (const event of (budget.approvalEvents ?? []).filter((entry) => entry.type !== 'REVISION')) {
    let cycle = cycles[cycles.length - 1];
    const revision = event.revision ?? cycle?.revision ?? budget.revision;
    if (!cycle || event.type === 'SUBMITTED' || cycle.revision !== revision) {
      cycle = { revision, events: [] };
      cycles.push(cycle);
    }
    cycle.events.push(event);
  }

  const items: BudgetHistoryItem[] = cycles.flatMap((cycle) => {
    const version = versions.get(cycle.revision);
    const previousRevision = [...versions.keys()]
      .filter((revision) => revision < cycle.revision && versions.get(revision)?.approved)
      .sort((left, right) => right - left)[0];
    const previous = versions.get(previousRevision);
    const changes =
      version && (previous || cycle.revision === 1)
        ? accountChanges(previous?.lines ?? [], version.lines)
        : undefined;
    const approved = version?.approved && !cycle.events.some((event) => event.type === 'REJECTED');
    const finalApprovalIndex = approved
      ? cycle.events.reduce((last, event, index) => (event.type === 'APPROVED' ? index : last), -1)
      : -1;

    return cycle.events.map((event, index) => {
      const finalApproval = index === finalApprovalIndex;
      const summaryKind = finalApproval
        ? 'approved'
        : event.type === 'SUBMITTED' && finalApprovalIndex === -1
          ? 'submitted'
          : undefined;
      return {
        event,
        revision: cycle.revision,
        isRevision: cycle.revision > 1,
        effective: false,
        finalApproval,
        changes:
          summaryKind && changes !== undefined
            ? { kind: summaryKind, accounts: changes }
            : undefined,
      };
    });
  });

  const effectiveItem = items
    .filter((item) => item.finalApproval && item.revision === effectiveRevision)
    .pop();
  if (effectiveItem) effectiveItem.effective = true;

  const stage = budget.approvalStage;
  const pendingLevel =
    budget.status === 'PENDING_APPROVAL' && stage !== null
      ? (budget.pendingApprovers.find((level) => level.level === stage)?.name ??
        budget.approvalPlan[stage]?.name)
      : undefined;
  return {
    items,
    pending: pendingLevel ? { name: pendingLevel, revision: budget.revision } : null,
  };
}

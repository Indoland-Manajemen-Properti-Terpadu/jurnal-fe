import type { Budget, BudgetApprovalEvent, BudgetLine } from './budget';

export const historyLines = (amount: number): BudgetLine[] => [{ account: 'a1', month: 1, amount }];
export const historyEvent = (
  type: BudgetApprovalEvent['type'],
  revision: number,
  details: Partial<BudgetApprovalEvent> = {}
): BudgetApprovalEvent => ({
  id: `${type}-${revision}-${details.levelName ?? ''}`,
  type,
  revision,
  at: revision === 1 ? '2026-11-04T09:29:00Z' : '2026-11-04T02:35:00Z',
  actorName: revision === 1 ? 'Admin Sistem' : 'Maya Sari',
  roleName: revision === 1 ? 'Superadmin' : 'Accounting',
  ...details,
});

/** The reference: initial Rp2 approved, then a Rp2m revision waiting for Chief Finance. */
export const pendingHistoryBudget = (): Budget => ({
  id: 'budget',
  year: 2026,
  name: 'Anggaran 2026',
  revision: 2,
  status: 'PENDING_APPROVAL',
  updatedAt: '2026-11-04T02:35:00Z',
  note: 'target a',
  rejectionReason: '',
  canDecide: true,
  canEdit: false,
  precision: 2,
  approvalStage: 0,
  approvalPlan: [
    { name: 'Chief Finance', mode: 'ANY', roles: [] },
    { name: 'Building Manager', mode: 'ANY', roles: [] },
  ],
  pendingApprovers: [
    { level: 0, name: 'Chief Finance', roles: [] },
    { level: 1, name: 'Building Manager', roles: [] },
  ],
  approvedVersion: {
    name: 'Anggaran 2026',
    note: 'tes',
    revision: 1,
    lines: historyLines(2),
    approvedAt: '2026-11-04T09:29:00Z',
  },
  lines: historyLines(2000000),
  history: [
    {
      revision: 1,
      name: 'Anggaran 2026',
      changedAt: '2026-11-04T02:35:00Z',
      changedBy: 'maker',
      note: 'target a',
      wasApproved: true,
      lines: historyLines(2),
    },
  ],
  approvalEvents: [
    historyEvent('SUBMITTED', 1, { note: 'tes' }),
    historyEvent('APPROVED', 1, { levelName: 'Chief Finance' }),
    historyEvent('APPROVED', 1, { levelName: 'Building Manager' }),
    historyEvent('REVISION', 2, { note: 'target a' }),
    historyEvent('SUBMITTED', 2, { note: 'target a' }),
  ],
  rows: [],
});

export type BudgetLine = { account: string; month: number; amount: number };
export type BudgetSummary = {
  id: string;
  year: number;
  name: string;
  status: 'DRAFT' | 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
  revision: number;
  updatedAt: string;
};
export type BudgetRevision = {
  revision: number;
  name: string;
  changedAt: string;
  changedBy: string;
  changedByName?: string;
  note: string;
  wasApproved?: boolean;
  lines: BudgetLine[];
};
export type BudgetApprovalEvent = {
  id: string;
  type: 'CREATED' | 'SUBMITTED' | 'APPROVED' | 'REJECTED' | 'REVISION';
  at: string;
  actorName: string;
  levelName?: string;
  roleName?: string;
  revision?: number;
  note?: string;
};
export type BudgetRow = {
  account: string;
  accountNumber: string;
  accountName: string;
  categoryID: string;
  month: number;
  planned: number;
  actual: number;
  variance: number;
  utilizationPercent: number | null;
  warning: boolean;
  unplanned?: boolean;
  condition?: 'ON_TRACK' | 'OUTSIDE_BUDGET' | 'BELOW_TARGET' | 'OVER_BUDGET' | 'NEAR_LIMIT';
};
export type Budget = BudgetSummary & {
  note: string;
  rejectionReason: string;
  approvalStage: number | null;
  approvalPlan: { name: string; mode: string; roles: { role: string; name: string }[] }[];
  pendingApprovers: {
    level: number;
    name: string;
    roles: { id: string; name: string; approved: boolean }[];
    assignees?: string[];
  }[];
  canDecide: boolean;
  canEdit: boolean;
  approvedVersion: {
    name: string;
    note: string;
    revision: number;
    lines: BudgetLine[];
    approvedAt: string;
  } | null;
  precision: number;
  lines: BudgetLine[];
  history: BudgetRevision[];
  approvalEvents?: BudgetApprovalEvent[];
  rows: BudgetRow[];
};
export type BudgetAccount = { id: string; name: string; accountNumber: string; categoryID: string };
export type SaveBudget = { name: string; note: string; lines: BudgetLine[] };
export type BudgetEvidenceEntry = {
  id: string;
  transactionDate: string;
  description: string;
  debit: number;
  credit: number;
  journalId: string | null;
  transactionNumber: number | null;
  referenceNumber: string | null;
  journalStatus: string | null;
};
export type BudgetEvidence = {
  account: string;
  month: number;
  year: number;
  precision: number;
  normalBalance: string;
  debit: number;
  credit: number;
  actual: number;
  count: number;
  entries: BudgetEvidenceEntry[];
};

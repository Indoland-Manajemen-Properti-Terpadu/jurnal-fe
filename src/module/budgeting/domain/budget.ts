export type BudgetLine = { account: string; month: number; amount: number };
export type BudgetSummary = {
  id: string;
  year: number;
  name: string;
  revision: number;
  updatedAt: string;
};
export type BudgetRevision = {
  revision: number;
  name: string;
  changedAt: string;
  changedBy: string;
  note: string;
  lines: BudgetLine[];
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
};
export type Budget = BudgetSummary & {
  precision: number;
  lines: BudgetLine[];
  history: BudgetRevision[];
  rows: BudgetRow[];
};
export type BudgetAccount = { id: string; name: string; accountNumber: string; categoryID: string };
export type SaveBudget = { name: string; lines: BudgetLine[] };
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

import apiClient from '@/lib/http/apiClient';
import type {
  Budget,
  BudgetAccount,
  BudgetEvidence,
  BudgetSummary,
  SaveBudget,
} from '../domain/budget';

const BASE = '/v1/budgets';
type Envelope<T> = { data: T };

export async function listBudgets(): Promise<BudgetSummary[]> {
  const response = await apiClient.get<Envelope<BudgetSummary[]>>(BASE);
  return response.data.data;
}

export async function getBudget(year: number): Promise<Budget> {
  const response = await apiClient.get<Envelope<Budget>>(`${BASE}/${year}`);
  return response.data.data;
}

export async function getBudgetEvidence(
  year: number,
  account: string,
  month: number
): Promise<BudgetEvidence> {
  const response = await apiClient.get<Envelope<BudgetEvidence>>(`${BASE}/${year}/evidence`, {
    params: { account, month },
  });
  return response.data.data;
}

export async function getBudgetAccounts(): Promise<{
  accounts: BudgetAccount[];
  precision: number;
}> {
  const response = await apiClient.get<Envelope<{ accounts: BudgetAccount[]; precision: number }>>(
    `${BASE}/accounts`
  );
  return response.data.data;
}

export async function createBudget(year: number, input: SaveBudget): Promise<BudgetSummary> {
  const response = await apiClient.post<Envelope<BudgetSummary>>(BASE, { year, ...input });
  return response.data.data;
}

export async function updateBudget(
  year: number,
  revision: number,
  note: string,
  input: SaveBudget
): Promise<BudgetSummary> {
  const response = await apiClient.put<Envelope<BudgetSummary>>(`${BASE}/${year}`, {
    ...input,
    revision,
    note,
  });
  return response.data.data;
}
export async function submitBudget(year: number): Promise<void> {
  await apiClient.post(`${BASE}/${year}/submit`);
}
export async function decideBudget(
  year: number,
  decision: 'approve' | 'reject',
  note: string
): Promise<void> {
  await apiClient.post(
    `${BASE}/${year}/${decision}`,
    decision === 'reject' ? { reason: note } : { note }
  );
}
export async function downloadBudget(
  year: number,
  format: 'pdf' | 'xlsx' | 'csv',
  mode: 'month' | 'ytd' | 'year' = 'year',
  month = 12
): Promise<Blob> {
  const response = await apiClient.get<Blob>(`${BASE}/${year}/export/${format}`, {
    responseType: 'blob',
    params: { mode, month },
  });
  return response.data;
}

import { useMutation, useQueries, useQuery, useQueryClient } from '@tanstack/react-query';
import { useAuthQueryScope } from '@/lib/http/useAuthQueryScope';
import type { BudgetSummary, SaveBudget } from '../../domain/budget';
import {
  createBudget,
  getBudget,
  getBudgetAccounts,
  getBudgetEvidence,
  listBudgets,
  updateBudget,
  submitBudget,
  decideBudget,
} from '../../infrastructure/budgetApi';

const key = ['budgets'] as const;
export const useBudgets = (enabled: boolean) => {
  const subject = useAuthQueryScope();
  return useQuery({
    queryKey: [...key, subject, 'list'],
    queryFn: listBudgets,
    enabled: enabled && subject !== 'anonymous',
  });
};
export const useBudget = (year: number, enabled: boolean) => {
  const subject = useAuthQueryScope();
  return useQuery({
    queryKey: [...key, subject, year],
    queryFn: () => getBudget(year),
    enabled: enabled && subject !== 'anonymous',
  });
};
export const useBudgetAccounts = (enabled: boolean) => {
  const subject = useAuthQueryScope();
  return useQuery({
    queryKey: [...key, subject, 'accounts'],
    queryFn: getBudgetAccounts,
    enabled: enabled && subject !== 'anonymous',
  });
};
export const useBudgetEvidence = (
  year: number,
  account: string,
  month: number,
  enabled: boolean
) => {
  const subject = useAuthQueryScope();
  return useQuery({
    queryKey: [...key, subject, 'evidence', year, account, month],
    queryFn: () => getBudgetEvidence(year, account, month),
    enabled: enabled && subject !== 'anonymous',
  });
};

export const useBudgetEvidenceForMonths = (
  year: number,
  account: string,
  months: number[],
  enabled: boolean
) => {
  const subject = useAuthQueryScope();
  return useQueries({
    queries: months.map((month) => ({
      queryKey: [...key, subject, 'evidence', year, account, month],
      queryFn: () => getBudgetEvidence(year, account, month),
      enabled: enabled && subject !== 'anonymous',
    })),
  });
};

export const useSaveBudget = () => {
  const client = useQueryClient();
  const subject = useAuthQueryScope();
  return useMutation({
    mutationFn: ({
      year,
      revision,
      note,
      input,
    }: {
      year: number;
      revision?: number;
      note: string;
      input: SaveBudget;
    }) => (revision ? updateBudget(year, revision, note, input) : createBudget(year, input)),
    onSuccess: async (saved) => {
      client.setQueryData<BudgetSummary[]>([...key, subject, 'list'], (current) => {
        const withoutYear = (current ?? []).filter((budget) => budget.year !== saved.year);
        return [saved, ...withoutYear].sort((a, b) => b.year - a.year);
      });
      await client.invalidateQueries({ queryKey: key });
    },
  });
};
export const useBudgetAction = () => {
  const client = useQueryClient();
  return useMutation({
    mutationFn: ({
      year,
      action,
      note = '',
    }: {
      year: number;
      action: 'submit' | 'approve' | 'reject';
      note?: string;
    }) => (action === 'submit' ? submitBudget(year) : decideBudget(year, action, note)),
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
};

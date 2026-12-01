import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { SaveBudget } from '../../domain/budget';
import {
  createBudget,
  getBudget,
  getBudgetAccounts,
  getBudgetEvidence,
  listBudgets,
  updateBudget,
} from '../../infrastructure/budgetApi';

const key = ['budgets'] as const;
export const useBudgets = (enabled: boolean) =>
  useQuery({ queryKey: [...key, 'list'], queryFn: listBudgets, enabled });
export const useBudget = (year: number, enabled: boolean) =>
  useQuery({ queryKey: [...key, year], queryFn: () => getBudget(year), enabled });
export const useBudgetAccounts = (enabled: boolean) =>
  useQuery({ queryKey: [...key, 'accounts'], queryFn: getBudgetAccounts, enabled });
export const useBudgetEvidence = (year: number, account: string, month: number, enabled: boolean) =>
  useQuery({
    queryKey: [...key, 'evidence', year, account, month],
    queryFn: () => getBudgetEvidence(year, account, month),
    enabled,
  });

export const useSaveBudget = () => {
  const client = useQueryClient();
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
    onSuccess: () => client.invalidateQueries({ queryKey: key }),
  });
};

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ExpenseDraftPreviewInput,
  ExpenseDraftInput,
  ExpenseListParams,
} from '@/module/costs/domain/expense';
import {
  approveExpense,
  cancelExpense,
  createExpenseDraft,
  getExpense,
  listExpenses,
  previewExpenseDraft,
  rejectExpense,
  returnExpense,
  searchExpenseContacts,
  submitExpense,
  updateExpenseDraft,
  uploadExpenseAttachments,
  verifyExpense,
} from '@/module/costs/infrastructure/costApi';

export const costKeys = {
  all: ['costs'] as const,
  lists: () => [...costKeys.all, 'list'] as const,
  list: (params: ExpenseListParams) => [...costKeys.lists(), params] as const,
  detail: (id: string) => [...costKeys.all, 'detail', id] as const,
  draftPreview: (input: ExpenseDraftPreviewInput) =>
    [...costKeys.all, 'draftPreview', input] as const,
  contacts: (search: string) => [...costKeys.all, 'contacts', search] as const,
};

export const useExpenses = (params: ExpenseListParams) =>
  useQuery({ queryKey: costKeys.list(params), queryFn: () => listExpenses(params) });

export const useExpense = (id: string | undefined) =>
  useQuery({
    queryKey: costKeys.detail(id ?? ''),
    queryFn: () => getExpense(id as string),
    enabled: Boolean(id),
  });

export const useExpenseDraftPreview = (input: ExpenseDraftPreviewInput, enabled: boolean) =>
  useQuery({
    queryKey: costKeys.draftPreview(input),
    queryFn: () => previewExpenseDraft(input),
    enabled,
    staleTime: 30_000,
  });

export const useExpenseContacts = (search: string) =>
  useQuery({
    queryKey: costKeys.contacts(search),
    queryFn: () => searchExpenseContacts(search),
    staleTime: 5 * 60_000,
  });

const useRefreshCosts = () => {
  const queryClient = useQueryClient();
  return async (id?: string) => {
    await queryClient.invalidateQueries({ queryKey: costKeys.lists() });
    if (id) await queryClient.invalidateQueries({ queryKey: costKeys.detail(id) });
  };
};

export const useCreateExpenseDraft = () => {
  const refresh = useRefreshCosts();
  return useMutation({ mutationFn: createExpenseDraft, onSuccess: () => refresh() });
};

export const useUpdateExpenseDraft = () => {
  const refresh = useRefreshCosts();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: ExpenseDraftInput }) =>
      updateExpenseDraft(id, input),
    onSuccess: (expense) => refresh(expense.id),
  });
};

export const useUploadExpenseAttachments = () => {
  const refresh = useRefreshCosts();
  return useMutation({
    mutationFn: ({ id, files }: { id: string; files: File[] }) =>
      uploadExpenseAttachments(id, files),
    onSuccess: (_, variables) => refresh(variables.id),
  });
};

export const useExpenseAction = <TInput = string>(
  mutationFn: (args: { id: string; input: TInput }) => Promise<unknown>
) => {
  const refresh = useRefreshCosts();
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: TInput }) => mutationFn({ id, input }),
    onSuccess: (_, variables) => refresh(variables.id),
  });
};

export const useSubmitExpense = () => useExpenseAction(({ id }) => submitExpense(id));
export const useApproveExpense = () =>
  useExpenseAction(({ id, input }) => approveExpense(id, input));
export const useRejectExpense = () => useExpenseAction(({ id, input }) => rejectExpense(id, input));
export const useReturnExpense = () => useExpenseAction(({ id, input }) => returnExpense(id, input));
export const useCancelExpense = () => useExpenseAction(({ id, input }) => cancelExpense(id, input));
export const useVerifyExpense = () => useExpenseAction(({ id }) => verifyExpense(id));

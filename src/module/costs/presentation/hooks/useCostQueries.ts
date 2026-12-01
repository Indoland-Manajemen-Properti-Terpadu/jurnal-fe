import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type {
  ExpenseDraftInput,
  ExpenseListParams,
  ExpenseVerificationPreviewInput,
} from '@/module/costs/domain/expense';
import {
  approveExpense,
  cancelExpense,
  createExpenseDraft,
  getExpense,
  listExpenseDepartments,
  listExpenses,
  previewExpenseVerification,
  rejectExpense,
  returnExpense,
  searchExpenseSuppliers,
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
  verificationPreview: (id: string, input: ExpenseVerificationPreviewInput) =>
    [...costKeys.all, 'verificationPreview', id, input] as const,
  suppliers: (search: string) => [...costKeys.all, 'suppliers', search] as const,
  departments: () => [...costKeys.all, 'departments'] as const,
};

export const useExpenses = (params: ExpenseListParams) =>
  useQuery({ queryKey: costKeys.list(params), queryFn: () => listExpenses(params) });

export const useExpense = (id: string | undefined) =>
  useQuery({
    queryKey: costKeys.detail(id ?? ''),
    queryFn: () => getExpense(id as string),
    enabled: Boolean(id),
  });

export const useExpenseVerificationPreview = (
  id: string | undefined,
  input: ExpenseVerificationPreviewInput,
  enabled: boolean
) =>
  useQuery({
    queryKey: costKeys.verificationPreview(id ?? '', input),
    queryFn: () => previewExpenseVerification(id as string, input),
    enabled: Boolean(id) && enabled,
  });

export const useExpenseSuppliers = (search: string) =>
  useQuery({
    queryKey: costKeys.suppliers(search),
    queryFn: () => searchExpenseSuppliers(search),
    staleTime: 5 * 60_000,
  });

export const useExpenseDepartments = () =>
  useQuery({
    queryKey: costKeys.departments(),
    queryFn: listExpenseDepartments,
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
export const useVerifyExpense = () =>
  useExpenseAction<unknown>(({ id, input }) => verifyExpense(id, input));

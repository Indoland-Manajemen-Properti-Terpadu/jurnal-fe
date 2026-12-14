import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  actOnCashAdvance,
  createCashAdvance,
  createCashAdvancePaymentRequest,
  eligibleCashAdvancesForExpense,
  getCashAdvance,
  listCashAdvances,
  refundCashAdvance,
  updateCashAdvance,
} from '@/module/cash-advance/infrastructure/cashAdvanceApi';
import type { CashAdvanceDraft } from '@/module/cash-advance/domain/cashAdvance';

const allKey = ['cash-advances'] as const;
const eligibleKey = ['cash-advances', 'eligible'] as const;
const detailKey = (id: string) => ['cash-advances', 'detail', id] as const;

export const useCashAdvances = () => useQuery({ queryKey: allKey, queryFn: listCashAdvances });
export const useCashAdvance = (id?: string) =>
  useQuery({
    queryKey: detailKey(id ?? ''),
    queryFn: () => getCashAdvance(id as string),
    enabled: Boolean(id),
  });
export const useEligibleCashAdvances = () =>
  useQuery({ queryKey: eligibleKey, queryFn: eligibleCashAdvancesForExpense, staleTime: 30_000 });

const useRefresh = () => {
  const queryClient = useQueryClient();
  return async (id?: string) => {
    await queryClient.invalidateQueries({ queryKey: allKey });
    await queryClient.invalidateQueries({ queryKey: eligibleKey });
    if (id) await queryClient.invalidateQueries({ queryKey: detailKey(id) });
  };
};

export const useCashAdvanceDraft = (editingId?: string) => {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: (input: CashAdvanceDraft) =>
      editingId ? updateCashAdvance(editingId, input) : createCashAdvance(input),
    onSuccess: (advance) => refresh(advance.id),
  });
};

export const useCashAdvanceAction = () => {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({
      id,
      action,
      body,
    }: {
      id: string;
      action: string;
      body?: Record<string, unknown>;
    }) => actOnCashAdvance(id, action, body),
    onSuccess: (advance) => refresh(advance.id),
  });
};

export const useCashAdvancePaymentRequest = () => {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({
      id,
      input,
      reimbursement,
    }: {
      id: string;
      input: { paymentSchedule: string; depositAccount: string; memo?: string };
      reimbursement?: boolean;
    }) => createCashAdvancePaymentRequest(id, input, reimbursement),
    onSuccess: (_, variables) => refresh(variables.id),
  });
};

export const useCashAdvanceRefund = () => {
  const refresh = useRefresh();
  return useMutation({
    mutationFn: ({
      id,
      input,
    }: {
      id: string;
      input: { transactionDate: string; account: string; amount: number; memo?: string };
    }) => refundCashAdvance(id, input),
    onSuccess: (advance) => refresh(advance.id),
  });
};

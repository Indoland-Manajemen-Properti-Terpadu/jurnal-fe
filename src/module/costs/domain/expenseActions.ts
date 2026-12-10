import type { Expense, ExpenseStatusFilter } from '@/module/costs/domain/expense';

export type ExpenseActionKind = 'verify' | 'approve' | 'payment';

export interface ExpenseActionItem {
  key: string;
  kind: ExpenseActionKind;
  expense: Expense;
  paymentRequest: Expense['paymentRequestRefs'][number] | null;
  waitingDays: number | null;
}

export interface ExpenseActionPermissions {
  canUpdateApproval: boolean;
  canCreatePaymentRequest: boolean;
  canCreatePaymentVoucher: boolean;
  isSuperAdmin: boolean;
}

export const EXPENSE_ACTION_STATUSES: ExpenseStatusFilter[] = [
  'pending_verification',
  'pending_approval',
  'unpaid',
  'overdue',
];

const ACTIVE_PAYMENT_REQUEST_STATUSES = new Set([
  'DRAFT',
  'PENDING_APPROVAL',
  'APPROVED',
  'PROCESSED',
]);
const WORKFLOW_ACTIONS = new Set(['SUBMITTED', 'RESUBMITTED', 'VERIFIED', 'APPROVED', 'POSTED']);
const DAY_MS = 24 * 60 * 60 * 1000;

const waitingDays = (expense: Expense, now: number): number | null => {
  const latestEvent = expense.expenseLog
    .filter((entry) => WORKFLOW_ACTIONS.has(entry.action) && entry.at)
    .sort((left, right) => right.at.localeCompare(left.at))[0];
  if (!latestEvent) return null;
  const timestamp = Date.parse(latestEvent.at);
  return Number.isFinite(timestamp) ? Math.max(0, Math.floor((now - timestamp) / DAY_MS)) : null;
};

export const activePaymentRequest = (expense: Pick<Expense, 'paymentRequestRefs'>) =>
  [...expense.paymentRequestRefs]
    .reverse()
    .find((request) => ACTIVE_PAYMENT_REQUEST_STATUSES.has(request.status.trim().toUpperCase())) ??
  null;

/**
 * Select only expense actions the signed-in user can perform. Approval flags come from the
 * expense's saved workflow; payment requests require the separate payment-request permission.
 */
export const buildExpenseActionItems = (
  expenses: readonly Expense[],
  permissions: ExpenseActionPermissions,
  now = Date.now()
): ExpenseActionItem[] => {
  const items = expenses.flatMap((expense): ExpenseActionItem[] => {
    if (
      permissions.canUpdateApproval &&
      expense.expenseStage === 'PENDING_VERIFICATION' &&
      expense.canVerify &&
      expense.canDecide
    ) {
      return [
        {
          key: `verify-${expense.id}`,
          kind: 'verify',
          expense,
          paymentRequest: null,
          waitingDays: waitingDays(expense, now),
        },
      ];
    }
    if (
      permissions.canUpdateApproval &&
      expense.expenseStage === 'PENDING_APPROVAL' &&
      expense.canDecide
    ) {
      return [
        {
          key: `approve-${expense.id}`,
          kind: 'approve',
          expense,
          paymentRequest: null,
          waitingDays: waitingDays(expense, now),
        },
      ];
    }
    const request = activePaymentRequest(expense);
    const hasPaymentAction = request
      ? (request.status.trim().toUpperCase() === 'APPROVED' &&
          permissions.canCreatePaymentVoucher) ||
        permissions.isSuperAdmin
      : permissions.canCreatePaymentRequest;
    if (
      hasPaymentAction &&
      expense.expenseStage === 'POSTED' &&
      expense.remainingAmount > 0 &&
      !expense.paidDirect
    ) {
      return [
        {
          key: `payment-${expense.id}`,
          kind: 'payment',
          expense,
          paymentRequest: request,
          waitingDays: waitingDays(expense, now),
        },
      ];
    }
    return [];
  });

  return items.sort((left, right) => {
    const waitDifference = (right.waitingDays ?? -1) - (left.waitingDays ?? -1);
    return (
      waitDifference ||
      left.expense.transactionNumber.localeCompare(right.expense.transactionNumber)
    );
  });
};

import type { Budget } from '../../domain/budget';
import { BudgetHistory } from './BudgetHistory';

type Props = {
  budget?: Budget;
  hidden: boolean;
  accountOptions: { value: string; label: string }[];
  money: (value: number) => string;
  currentLanguage: string;
};

export function BudgetApprovalHistorySection({
  budget,
  hidden,
  accountOptions,
  money,
  currentLanguage,
}: Props) {
  const showHistory =
    !hidden &&
    budget &&
    (budget.history.length > 0 ||
      (budget.approvalEvents?.length ?? 0) > 0 ||
      budget.status === 'APPROVED' ||
      Boolean(budget.approvedVersion));
  if (!budget || !showHistory) return null;

  return (
    <BudgetHistory
      budget={budget}
      accountOptions={accountOptions}
      money={money}
      currentLanguage={currentLanguage}
    />
  );
}

import { NeedActionsDialog } from '@/components/NeedActionsDialog/NeedActionsDialog';
import { useApprovalBadgeCounts } from '@/module/approval-badges';
import { t } from '@/i18n';
import { getBudget, listBudgets } from '@/module/budgeting/infrastructure/budgetApi';
import { routes } from '@/router/routes';

export function BudgetNeedActionsDialog({
  onSelectYear,
}: Readonly<{ onSelectYear: (year: number) => void }>) {
  const count = useApprovalBadgeCounts().data?.budget ?? 0;
  return (
    <NeedActionsDialog
      count={count}
      queryKey={['budget']}
      load={async () => {
        const years = (await listBudgets()).filter(
          (budget) => budget.status === 'PENDING_APPROVAL'
        );
        const budgets = await Promise.all(years.map((budget) => getBudget(budget.year)));
        return budgets
          .filter((budget) => budget.canDecide)
          .map((budget) => ({
            id: budget.id,
            title: t('budget', undefined, 'needActions'),
            number: budget.name || `Anggaran ${budget.year}`,
            detail: String(budget.year),
            date: budget.updatedAt,
            path: `${routes.budgeting.planning}?year=${budget.year}`,
            action: t('reviewBudget', undefined, 'needActions'),
          }));
      }}
      onAction={(item) => onSelectYear(Number(item.detail))}
    />
  );
}

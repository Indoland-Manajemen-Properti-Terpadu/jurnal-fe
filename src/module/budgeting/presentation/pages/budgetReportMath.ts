import type { BudgetRow } from '../../domain/budget';
import { sumMoney } from '../../domain/budgetDraft';

export type BudgetMetrics = { planned: number; actual: number; variance: number };
export type BudgetCondition = NonNullable<BudgetRow['condition']>;
export type BudgetAccountPeriod = BudgetRow & {
  month: number | 0;
  details: BudgetRow[];
};

export const isRevenueCategory = (categoryID: string) => ['PDP', 'PLN'].includes(categoryID);

export const sumBudgetRows = (rows: BudgetRow[]): BudgetMetrics => ({
  planned: sumMoney(rows.map((row) => row.planned)),
  actual: sumMoney(rows.map((row) => row.actual)),
  variance: sumMoney(rows.map((row) => row.variance)),
});

export const combineBudgetMetrics = (
  revenue: BudgetMetrics,
  expense: BudgetMetrics
): BudgetMetrics => ({
  planned: sumMoney([revenue.planned, -expense.planned]),
  actual: sumMoney([revenue.actual, -expense.actual]),
  variance: sumMoney([revenue.variance, expense.variance]),
});

export const subtractBudgetMetrics = (
  left: BudgetMetrics,
  right: BudgetMetrics
): BudgetMetrics => ({
  planned: sumMoney([left.planned, -right.planned]),
  actual: sumMoney([left.actual, -right.actual]),
  variance: sumMoney([left.variance, right.variance]),
});

export const budgetCondition = (metrics: BudgetMetrics, isRevenue: boolean): BudgetCondition => {
  if (metrics.planned === 0 && metrics.actual !== 0) return 'OUTSIDE_BUDGET';
  if (isRevenue) return metrics.actual < metrics.planned ? 'BELOW_TARGET' : 'ON_TRACK';
  if (metrics.actual > metrics.planned) return 'OVER_BUDGET';
  if (metrics.planned > 0 && metrics.actual >= metrics.planned * 0.9) return 'NEAR_LIMIT';
  return 'ON_TRACK';
};

export const groupAccountsForPeriod = (
  rows: BudgetRow[],
  inPeriod: (month: number) => boolean,
  monthly = false
): BudgetAccountPeriod[] => {
  const grouped = new Map<string, BudgetRow[]>();
  rows.forEach((row) => grouped.set(row.account, [...(grouped.get(row.account) ?? []), row]));
  const accounts: BudgetAccountPeriod[] = [];
  grouped.forEach((details) => {
    const selected = details.filter((row) => inPeriod(row.month));
    const reportRows = selected.length
      ? selected
      : details.filter((row) => row.month < 1 || row.month > 12);
    if (reportRows.length === 0) return;
    const first = reportRows[0];
    const metrics = sumBudgetRows(reportRows);
    const condition = budgetCondition(metrics, isRevenueCategory(first.categoryID));
    accounts.push({
      ...first,
      ...metrics,
      month: monthly ? first.month : 0,
      utilizationPercent:
        metrics.planned > 0 ? Math.round((metrics.actual / metrics.planned) * 100) : null,
      warning: condition === 'NEAR_LIMIT' || condition === 'OVER_BUDGET',
      unplanned: condition === 'OUTSIDE_BUDGET',
      condition,
      details: details.slice().sort((left, right) => left.month - right.month),
    });
  });

  return accounts.sort((left, right) =>
    left.accountNumber.localeCompare(right.accountNumber, undefined, { numeric: true })
  );
};

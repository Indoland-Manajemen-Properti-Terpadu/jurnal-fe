import type { BudgetAccount, BudgetLine } from '../../domain/budget';
import { sumAmounts } from '../../domain/budgetDraft';

export const categories = ['PDP', 'HPP', 'BOP', 'PLN', 'BLN'];
export const categoryKey: Record<string, string> = {
  PDP: 'revenueBusiness',
  HPP: 'costOfSales',
  BOP: 'operatingExpense',
  PLN: 'otherRevenue',
  BLN: 'otherExpense',
};

export const parseBudgetInput = (value: number | string) => {
  if (typeof value === 'number') return value;
  return Number(value.includes(',') ? value.replaceAll('.', '').replace(',', '.') : value);
};

export function editorMath(accounts: BudgetAccount[], precision: number, language: string) {
  const number = (value: number) =>
    new Intl.NumberFormat(language === 'id' ? 'id-ID' : 'en-US', {
      minimumFractionDigits: precision,
      maximumFractionDigits: precision,
    }).format(value);
  const categoryOf = (group: BudgetLine[]) =>
    accounts.find((account) => account.id === group[0].account)?.categoryID;
  const total = (groups: BudgetLine[][], month: number) =>
    sumAmounts(
      groups.map((group) =>
        month === 0
          ? sumAmounts(
              group.map((line) => line.amount),
              precision
            )
          : (group[month - 1]?.amount ?? 0)
      ),
      precision
    );
  return { number, categoryOf, total };
}

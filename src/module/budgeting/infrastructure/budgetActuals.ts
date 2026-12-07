import type { SupportedLanguage } from '@/i18n';
import { profitLossApi } from '@/module/reports';
import type { BudgetLine } from '../domain/budget';
import { draftFromLines } from '../domain/budgetDraft';

export async function budgetLinesFromPreviousActual(
  year: number,
  accountIds: string[],
  language: SupportedLanguage,
  fallbackMessage: string
): Promise<BudgetLine[]> {
  const allowed = new Set(accountIds);
  const reports = await Promise.all(
    Array.from({ length: 12 }, (_, index) => {
      const month = String(index + 1).padStart(2, '0');
      const lastDay = new Date(year - 1, index + 1, 0).getDate();
      return profitLossApi.getReport(
        {
          startDate: `${year - 1}-${month}-01`,
          endDate: `${year - 1}-${month}-${lastDay}`,
        },
        { lang: language, fallbackMessage }
      );
    })
  );
  return draftFromLines(
    reports.flatMap((report, index) =>
      report.rows
        .filter(
          (row) => row.type === 'account' && allowed.has(row.accountId) && (row.amount ?? 0) > 0
        )
        .map((row) => ({
          account: row.accountId,
          month: index + 1,
          amount: Math.round((row.amount ?? 0) / 1000) * 1000,
        }))
    )
  );
}

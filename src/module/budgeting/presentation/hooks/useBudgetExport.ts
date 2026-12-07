import { notifications } from '@mantine/notifications';
import { useTranslation } from '@/i18n';
import { downloadBudget } from '../../infrastructure/budgetApi';

export function useBudgetExport() {
  const { t } = useTranslation('budgeting');
  return async (
    year: number,
    format: 'pdf' | 'xlsx' | 'csv',
    mode: 'month' | 'ytd' | 'year' = 'year',
    month = 12
  ) => {
    try {
      const blob = await downloadBudget(year, format, mode, month);
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `anggaran-${year}-${mode}.${format}`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 0);
    } catch {
      notifications.show({ color: 'red', message: t('exportFailed') });
    }
  };
}

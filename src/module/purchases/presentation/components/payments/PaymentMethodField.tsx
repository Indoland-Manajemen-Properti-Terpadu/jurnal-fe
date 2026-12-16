import { Select } from '@mantine/core';
import { useTranslation } from '@/i18n';
import { usePaymentMethodOptions } from '@/module/purchases/presentation/hooks/usePurchaseQueries';

interface PaymentMethodFieldProps {
  value: string;
  onChange: (id: string, adminFee?: number) => void;
  required?: boolean;
  error?: string;
}

/** How the money leaves: the method suggests the account and carries the default admin fee. */
export const PaymentMethodField = ({
  value,
  onChange,
  required,
  error,
}: Readonly<PaymentMethodFieldProps>) => {
  const { t } = useTranslation('purchases');
  const { data: methods = [], isLoading } = usePaymentMethodOptions();
  return (
    <Select
      radius="md"
      searchable
      clearable
      label={t('payments.form.method')}
      withAsterisk={required}
      error={error}
      placeholder={t('payments.form.methodPlaceholder')}
      data={methods.map((method) => ({ value: method.id, label: method.name }))}
      value={value || null}
      disabled={isLoading}
      onChange={(id) =>
        onChange(id ?? '', methods.find((method) => method.id === id)?.adminFee ?? 0)
      }
    />
  );
};

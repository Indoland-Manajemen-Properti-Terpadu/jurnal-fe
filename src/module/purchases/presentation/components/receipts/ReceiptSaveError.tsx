import { Alert, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { ApiError } from '@/lib/http/apiError';

export const ReceiptSaveError = ({ error }: Readonly<{ error: ApiError | null }>) => {
  const { t } = useTranslation('purchases');
  if (!error) return null;
  return (
    <Alert
      color="red"
      role="alert"
      title={error.serverMessage || error.validationMessage || t('receipts.form.saveFailed')}
    >
      {error.fieldErrors.map((item) => (
        <Text key={`${item.field}:${item.message}`} size="sm">
          {item.field}: {item.message}
        </Text>
      ))}
    </Alert>
  );
};

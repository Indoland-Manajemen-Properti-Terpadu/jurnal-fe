import { Alert, Button, Stack, Text } from '@mantine/core';
import { IconInfoCircle } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import type { Expense } from '@/module/costs/domain/expense';
import { routes } from '@/router/routes';

export default function ExpenseActivePaymentRequestAlert({
  request,
}: Readonly<{ request: Expense['paymentRequestRefs'][number] }>) {
  const { t } = useTranslation('costs');
  const status = request.status.trim().toUpperCase();

  return (
    <Alert
      color="blue"
      icon={<IconInfoCircle size={18} />}
      title={t('detail.paymentRequestActiveTitle')}
    >
      <Stack gap="xs" align="flex-start">
        <Text size="sm">
          {t('detail.paymentRequestActiveDescription', {
            number: request.number || t('detail.paymentRequest'),
            status: t(`detail.paymentStatuses.${status}`, {
              defaultValue: request.status,
            }),
          })}
        </Text>
        <Button
          component={Link}
          to={routes.purchases.paymentRequestDetail.replace(':id', request.id)}
          variant="light"
          size="xs"
        >
          {t('detail.paymentRequestActiveLink')}
        </Button>
      </Stack>
    </Alert>
  );
}

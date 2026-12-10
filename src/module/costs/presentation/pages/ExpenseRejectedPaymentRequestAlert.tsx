import { Alert, Group, Stack, Text } from '@mantine/core';
import { IconAlertTriangle } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import type { Expense } from '@/module/costs/domain/expense';
import { formatExpenseDateTime } from '@/module/costs/presentation/format';
import { routes } from '@/router/routes';

export default function ExpenseRejectedPaymentRequestAlert({
  request,
  remainingAmount,
  paidPaymentRequests,
}: Readonly<{
  request: Expense['paymentRequestRefs'][number];
  remainingAmount: number;
  paidPaymentRequests: Expense['paymentRequestRefs'];
}>) {
  const { t, currentLanguage } = useTranslation('costs');

  return (
    <Alert
      color="orange"
      icon={<IconAlertTriangle size={18} />}
      title={t('detail.paymentRejectedTitle')}
    >
      <Stack gap={4}>
        <Text size="sm">
          <Text
            component={Link}
            to={routes.purchases.paymentRequestDetail.replace(':id', request.id)}
            fw={700}
            c="primary"
          >
            {request.number || t('detail.paymentRequest')}
          </Text>{' '}
          {t('detail.paymentRejectedBy', {
            name: request.rejectedByName || t('detail.unknownReviewer'),
            date: formatExpenseDateTime(request.rejectedAt, currentLanguage),
          })}
          {request.rejectionReason && (
            <> {t('detail.paymentRejectedReason', { reason: request.rejectionReason })}</>
          )}
        </Text>
        {remainingAmount > 0 ? (
          <Text size="sm">{t('detail.paymentRejectedGuidance')}</Text>
        ) : (
          <Stack gap={4}>
            <Text size="sm">{t('detail.paymentRejectedPaidGuidance')}</Text>
            {paidPaymentRequests.length > 0 && (
              <Group gap="xs" wrap="wrap">
                <Text size="sm">{t('detail.paymentPaidVia')}</Text>
                {paidPaymentRequests.map((paymentRequest) => (
                  <Text
                    key={paymentRequest.id}
                    component={Link}
                    to={routes.purchases.paymentRequestDetail.replace(':id', paymentRequest.id)}
                    size="sm"
                    fw={700}
                    c="primary"
                  >
                    {paymentRequest.number || t('detail.paymentRequest')}
                  </Text>
                ))}
              </Group>
            )}
            <Text size="sm" fw={600}>
              {t('detail.paymentNoFurtherRequest')}
            </Text>
          </Stack>
        )}
      </Stack>
    </Alert>
  );
}

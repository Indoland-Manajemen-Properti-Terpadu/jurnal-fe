import { Badge, Group, Stack, Text } from '@mantine/core';
import { IconCreditCardPay } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import type { Expense } from '@/module/costs/domain/expense';
import { routes } from '@/router/routes';
import ExpenseInfoCard from './ExpenseInfoCard';

export default function ExpensePaymentRequestsPanel({
  expense,
  canCreatePaymentRequest,
}: Readonly<{
  expense: Expense;
  canCreatePaymentRequest: boolean;
}>) {
  const { t } = useTranslation('costs');

  return (
    <ExpenseInfoCard
      title={t('detail.payment')}
      description={t('detail.paymentDescription')}
      icon={IconCreditCardPay}
    >
      {expense.paymentRequestRefs.length > 0 ? (
        <Stack gap="xs">
          {expense.paymentRequestRefs.map((request) => (
            <Group
              key={request.id}
              justify="space-between"
              wrap="nowrap"
              p="sm"
              style={{ border: '1px solid var(--mantine-color-default-border)', borderRadius: 8 }}
            >
              <div>
                <Text
                  component={Link}
                  to={routes.purchases.paymentRequestDetail.replace(':id', request.id)}
                  fw={600}
                  size="sm"
                  c="primary"
                >
                  {request.number || t('detail.paymentRequest')}
                </Text>
                <Text size="xs" c="dimmed">
                  {t('detail.paymentRequestRef')}
                </Text>
              </div>
              {request.status && (
                <Badge variant="light" color="gray">
                  {t(`detail.paymentStatuses.${request.status}`, { defaultValue: request.status })}
                </Badge>
              )}
            </Group>
          ))}
        </Stack>
      ) : (
        <Stack gap={2}>
          <Text size="sm" c="dimmed">
            {expense.paidDirect ? t('detail.directPaymentRecorded') : t('detail.noPayments')}
          </Text>
          {canCreatePaymentRequest && (
            <Text size="xs" c="dimmed">
              {t('detail.noPaymentsAction')}
            </Text>
          )}
        </Stack>
      )}
    </ExpenseInfoCard>
  );
}

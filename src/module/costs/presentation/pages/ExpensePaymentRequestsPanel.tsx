import { Badge, Box, Stack, Table, Text } from '@mantine/core';
import { IconCreditCardPay } from '@tabler/icons-react';
import { Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import type { Expense } from '@/module/costs/domain/expense';
import { formatExpenseAmount } from '@/module/costs/presentation/format';
import { routes } from '@/router/routes';
import ExpenseInfoCard from './ExpenseInfoCard';

const paymentRequestStatusColors: Record<string, 'gray' | 'orange' | 'cyan' | 'red' | 'green'> = {
  PENDING_APPROVAL: 'orange',
  APPROVED: 'cyan',
  REJECTED: 'red',
  PROCESSED: 'orange',
  PAID: 'green',
  CANCELLED: 'red',
};

export default function ExpensePaymentRequestsPanel({
  expense,
  canCreatePaymentRequest,
}: Readonly<{
  expense: Expense;
  canCreatePaymentRequest: boolean;
}>) {
  const { t, currentLanguage } = useTranslation('costs');
  const paymentRequests = [...expense.paymentRequestRefs].sort((left, right) =>
    right.number.localeCompare(left.number, undefined, { numeric: true })
  );

  return (
    <ExpenseInfoCard
      title={t('detail.payment')}
      description={t('detail.paymentDescription')}
      icon={IconCreditCardPay}
      contentPadding={false}
    >
      {paymentRequests.length > 0 ? (
        <Table horizontalSpacing="md" verticalSpacing="md">
          <Table.Thead style={{ backgroundColor: 'var(--mantine-color-gray-0)' }}>
            <Table.Tr>
              <Table.Th style={{ textTransform: 'uppercase' }}>
                {t('detail.paymentColumnNumber')}
              </Table.Th>
              <Table.Th style={{ textTransform: 'uppercase' }}>
                {t('detail.paymentColumnStatus')}
              </Table.Th>
              <Table.Th ta="right" style={{ textTransform: 'uppercase' }}>
                {t('detail.paymentColumnAmount')}
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {paymentRequests.map((request) => {
              const normalizedStatus = request.status.trim().toUpperCase();
              const isRejected = normalizedStatus === 'REJECTED';
              return (
                <Table.Tr key={request.id}>
                  <Table.Td>
                    <Text
                      component={Link}
                      to={routes.purchases.paymentRequestDetail.replace(':id', request.id)}
                      fw={700}
                      size="sm"
                      c="primary"
                    >
                      {request.number || t('detail.paymentRequest')}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    {request.status && (
                      <Badge
                        variant="light"
                        color={paymentRequestStatusColors[normalizedStatus] ?? 'gray'}
                        radius="sm"
                        size="xs"
                        style={{
                          textTransform: 'none',
                          ...(isRejected
                            ? {
                                backgroundColor:
                                  'color-mix(in srgb, var(--mantine-color-red-5) 21%, white)',
                                color: 'var(--jurnal-color-danger-strong)',
                              }
                            : {}),
                        }}
                      >
                        {t(`detail.paymentStatuses.${normalizedStatus}`, {
                          defaultValue: request.status,
                        })}
                      </Badge>
                    )}
                  </Table.Td>
                  <Table.Td ta="right">
                    <Text fw={700} size="sm" style={{ fontVariantNumeric: 'tabular-nums' }}>
                      {request.amount === undefined
                        ? '—'
                        : formatExpenseAmount(request.amount, currentLanguage)}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      ) : (
        <Box p={{ base: 'md', sm: 'lg' }}>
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
        </Box>
      )}
    </ExpenseInfoCard>
  );
}

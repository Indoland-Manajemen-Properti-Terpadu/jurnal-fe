import { Box, SimpleGrid, Stack, Table, Text } from '@mantine/core';
import { IconFileInvoice, IconReceipt2 } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { expenseCategoryLabel, type Expense } from '@/module/costs/domain/expense';
import { formatExpenseAmount, formatExpenseLongDate } from '@/module/costs/presentation/format';
import ExpenseInfoCard from './ExpenseInfoCard';
import classes from './ExpenseInformationPanel.module.css';

export default function ExpenseInformationPanel({ expense }: Readonly<{ expense: Expense }>) {
  const { t, currentLanguage } = useTranslation('costs');
  const applicant = [
    expense.createdBy,
    expense.expenseLog.find((entry) => entry.action === 'SUBMITTED')?.by,
    expense.expenseLog.find((entry) => entry.action === 'DRAFT_SAVED')?.by,
  ].find((person) => person?.name);
  const applicantLabel = [applicant?.name, applicant?.position || applicant?.roles?.join(', ')]
    .filter(Boolean)
    .join(' · ');
  const fields = [
    { label: t('detail.recipient'), value: expense.vendor?.name || '—' },
    { label: t('detail.invoiceNumber'), value: expense.vendorInvoiceNumber || '—' },
    {
      label: t('detail.transactionDate'),
      value: formatExpenseLongDate(expense.transactionDate, currentLanguage),
    },
    ...(expense.paidDirect
      ? [
          {
            label: t('detail.paidDirectInfo'),
            value: [
              formatExpenseLongDate(expense.paidDirect.date, currentLanguage),
              expense.paidDirect.account
                ? `${expense.paidDirect.account.accountNumber} · ${expense.paidDirect.account.name}`
                : expense.paidDirect.source,
            ]
              .filter(Boolean)
              .join(' · '),
          },
        ]
      : [
          {
            label: t('detail.dueDate'),
            value: formatExpenseLongDate(expense.dueDate, currentLanguage),
          },
        ]),
    { label: t('detail.applicant'), value: applicantLabel || '—' },
    { label: t('detail.taxInvoiceNumber'), value: expense.taxInvoiceNumber || '—' },
    { label: t('detail.note'), value: expense.memo || '—' },
  ];

  return (
    <Stack gap="md">
      <ExpenseInfoCard
        title={t('detail.info')}
        description={t('detail.infoDescription')}
        icon={IconFileInvoice}
        contentPadding={false}
      >
        <SimpleGrid cols={{ base: 1, xs: 2 }} spacing={0} className={classes.grid}>
          {fields.map((field) => (
            <Box key={field.label} className={classes.field}>
              <DetailField label={field.label} value={field.value} />
            </Box>
          ))}
        </SimpleGrid>
      </ExpenseInfoCard>

      <ExpenseInfoCard
        title={t('form.linesTitle')}
        description={t('detail.linesDescription')}
        icon={IconReceipt2}
        contentPadding={false}
      >
        <Table.ScrollContainer minWidth={620} type="native">
          <Table verticalSpacing="sm" highlightOnHover>
            <Table.Thead>
              <Table.Tr>
                <Table.Th>{t('detail.line')}</Table.Th>
                <Table.Th>{t('detail.account')}</Table.Th>
                <Table.Th ta="right">{t('detail.dpp')}</Table.Th>
                <Table.Th ta="right">{t('detail.vatShort')}</Table.Th>
                <Table.Th ta="right">{t('detail.pph')}</Table.Th>
                <Table.Th ta="right">{t('detail.gross')}</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {expense.items.map((item) => (
                <Table.Tr key={item.id}>
                  <Table.Td>
                    <Text size="sm" fw={600}>
                      {item.description ||
                        expenseCategoryLabel(item.expenseCategory, currentLanguage)}
                    </Text>
                    <Text size="xs" c="dimmed">
                      {expenseCategoryLabel(item.expenseCategory, currentLanguage)}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    {item.account ? `${item.account.accountNumber} · ${item.account.name}` : '—'}
                  </Table.Td>
                  <Table.Td ta="right" style={{ whiteSpace: 'nowrap' }}>
                    {formatExpenseAmount(item.amount, currentLanguage)}
                  </Table.Td>
                  <Table.Td ta="right" style={{ whiteSpace: 'nowrap' }}>
                    {item.expensePpn || item.taxAmount > 0 ? (
                      <Stack gap={0} align="flex-end">
                        <Text size="xs" c="dimmed">
                          {item.ppnTax?.name || 'PPN'}
                        </Text>
                        <Text size="sm">
                          {formatExpenseAmount(item.taxAmount, currentLanguage)}
                        </Text>
                      </Stack>
                    ) : (
                      '—'
                    )}
                  </Table.Td>
                  <Table.Td ta="right" style={{ whiteSpace: 'nowrap' }}>
                    {item.expenseWithholdingAmount > 0 ? (
                      <Stack gap={0} align="flex-end">
                        <Text size="xs" c="dimmed">
                          {item.withholdingTax?.name || 'Pajak tambahan'}
                        </Text>
                        <Text size="sm" c="red.7">
                          −{formatExpenseAmount(item.expenseWithholdingAmount, currentLanguage)}
                        </Text>
                      </Stack>
                    ) : (
                      '—'
                    )}
                  </Table.Td>
                  <Table.Td ta="right" style={{ whiteSpace: 'nowrap' }}>
                    {formatExpenseAmount(item.expenseGross, currentLanguage)}
                  </Table.Td>
                </Table.Tr>
              ))}
            </Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </ExpenseInfoCard>
    </Stack>
  );
}

function DetailField({ label, value }: Readonly<{ label: string; value: string }>) {
  return (
    <Stack gap={3}>
      <Text size="xs" c="dimmed">
        {label}
      </Text>
      <Text size="sm" fw={600}>
        {value}
      </Text>
    </Stack>
  );
}

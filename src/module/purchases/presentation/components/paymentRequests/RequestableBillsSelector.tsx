import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';
import { Badge, Checkbox, Table, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type {
  PaymentRequestFormValues,
  RequestableBill,
} from '@/module/purchases/domain/paymentRequest';
import {
  formatAmount,
  formatDay,
  todayIso,
} from '@/module/purchases/presentation/components/shared/format';

interface RequestableBillsSelectorProps {
  bills: RequestableBill[];
  values: PaymentRequestFormValues;
  showErrors: boolean;
  hasSelectedVendor: boolean;
  loading: boolean;
  onChange: (amounts: Record<string, number>) => void;
}

/** Step 1: choose which open vendor bills will be paid. Amounts are allocated in the next step. */
export const RequestableBillsSelector = ({
  bills,
  values,
  showErrors,
  hasSelectedVendor,
  loading,
  onChange,
}: Readonly<RequestableBillsSelectorProps>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const today = todayIso();

  if (!hasSelectedVendor) {
    return (
      <Text size="sm" c="dimmed">
        {t('paymentRequests.form.pickVendorFirst')}
      </Text>
    );
  }
  if (loading) {
    return (
      <Text size="sm" c="dimmed">
        {t('paymentRequests.form.loadingBills')}
      </Text>
    );
  }
  if (bills.length === 0) {
    return (
      <Text size="sm" c="dimmed">
        {t('paymentRequests.form.noBills')}
      </Text>
    );
  }

  return (
    <>
      {showErrors && Object.keys(values.amounts).length === 0 && (
        <Text size="sm" c="red" role="alert">
          {t('paymentRequests.form.noBillChosen')}
        </Text>
      )}
      <Table.ScrollContainer type="native" minWidth={820}>
        <Table className={tableClasses.table} verticalSpacing="xs" horizontalSpacing="sm">
          <Table.Thead bg="var(--jurnal-color-surface-hover)">
            <Table.Tr>
              <Table.Th w={42} />
              {(['bill', 'vendor', 'dueDate', 'status', 'outstanding'] as const).map((key) => (
                <Table.Th key={key} ta={key === 'outstanding' ? 'right' : undefined}>
                  <Text size="xs" fw={700} c="dimmed">
                    {t(`paymentRequests.form.col.${key}`)}
                  </Text>
                </Table.Th>
              ))}
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {bills.map((bill) => {
              const picked = bill.id in values.amounts;
              const overdue = bill.dueDate !== null && bill.dueDate < today;
              return (
                <Table.Tr key={bill.id} bg={picked ? 'var(--mantine-color-blue-0)' : undefined}>
                  <Table.Td>
                    <Checkbox
                      checked={picked}
                      aria-label={t('paymentRequests.form.selectBill', { number: bill.number })}
                      onChange={(event) => {
                        const next = { ...values.amounts };
                        if (event.currentTarget.checked) next[bill.id] = bill.requestable;
                        else delete next[bill.id];
                        onChange(next);
                      }}
                    />
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm" fw={600} style={{ whiteSpace: 'nowrap' }}>
                      {bill.number}
                    </Text>
                    {bill.vendorInvoiceNumber && (
                      <Text size="xs" c="dimmed">
                        {bill.vendorInvoiceNumber}
                      </Text>
                    )}
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm">{bill.vendorName}</Text>
                  </Table.Td>
                  <Table.Td>
                    <Text size="sm" style={{ whiteSpace: 'nowrap' }}>
                      {formatDay(bill.dueDate, currentLanguage)}
                      {overdue && (
                        <Text span size="xs" c="red.7" fw={600} ml={6}>
                          {t('paymentRequests.form.overdue')}
                        </Text>
                      )}
                    </Text>
                  </Table.Td>
                  <Table.Td>
                    <Badge size="sm" variant="light" color="orange">
                      {bill.statusLabel || t(`paymentRequests.form.billStatus.${bill.status}`)}
                    </Badge>
                  </Table.Td>
                  <Table.Td ta="right">
                    <Text size="sm" fw={600} style={{ whiteSpace: 'nowrap' }}>
                      {formatAmount(bill.remainingAmount)}
                    </Text>
                  </Table.Td>
                </Table.Tr>
              );
            })}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </>
  );
};

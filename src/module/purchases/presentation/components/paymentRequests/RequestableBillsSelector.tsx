import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';
import { Badge, Button, Checkbox, Group, Table, Text } from '@mantine/core';
import { Fragment } from 'react';
import { useTranslation } from '@/i18n';
import type {
  PaymentRequestFormValues,
  RequestableBill,
} from '@/module/purchases/domain/paymentRequest';
import type { PartyRef } from '@/module/purchases/domain/purchaseCommon';
import {
  formatAmount,
  formatDay,
  todayIso,
} from '@/module/purchases/presentation/components/shared/format';

interface RequestableBillsSelectorProps {
  bills: RequestableBill[];
  vendors: Pick<PartyRef, 'id' | 'name'>[];
  values: PaymentRequestFormValues;
  showErrors: boolean;
  hasSelectedVendor: boolean;
  loading: boolean;
  onChange: (amounts: Record<string, number>) => void;
}

/** Step 1: choose which open vendor bills will be paid. Amounts are allocated in the next step. */
export const RequestableBillsSelector = ({
  bills,
  vendors,
  values,
  showErrors,
  hasSelectedVendor,
  loading,
  onChange,
}: Readonly<RequestableBillsSelectorProps>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const today = todayIso();
  const selectedIds = new Set(Object.keys(values.amounts));
  const allSelected = bills.length > 0 && bills.every((bill) => selectedIds.has(bill.id));
  const someSelected = bills.some((bill) => selectedIds.has(bill.id));
  const vendorGroups = vendors
    .map((vendor) => ({
      vendor,
      bills: bills.filter((bill) => bill.vendorId === vendor.id),
    }))
    .filter((group) => group.bills.length > 0);
  const groupedIds = new Set(vendorGroups.flatMap((group) => group.bills.map((bill) => bill.id)));
  const unmatchedBills = bills.filter((bill) => !groupedIds.has(bill.id));
  if (unmatchedBills.length > 0) {
    vendorGroups.push({
      vendor: { id: '__other__', name: unmatchedBills[0].vendorName },
      bills: unmatchedBills,
    });
  }

  const toggleBills = (billIds: string[], checked: boolean) => {
    const next = { ...values.amounts };
    billIds.forEach((id) => {
      if (checked) {
        const bill = bills.find((item) => item.id === id);
        if (bill) next[id] = bill.requestable;
      } else {
        delete next[id];
      }
    });
    onChange(next);
  };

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
      <Group justify="space-between" gap="sm" wrap="wrap">
        <Checkbox
          label={t('paymentRequests.form.selectAllBills')}
          checked={allSelected}
          indeterminate={!allSelected && someSelected}
          onChange={(event) =>
            toggleBills(
              bills.map((bill) => bill.id),
              event.currentTarget.checked
            )
          }
        />
        <Button variant="subtle" size="xs" disabled={!someSelected} onClick={() => onChange({})}>
          {t('paymentRequests.form.clearAll')}
        </Button>
      </Group>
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
            {vendorGroups.map(({ vendor, bills: vendorBills }) => {
              const groupIds = vendorBills.map((bill) => bill.id);
              const groupSelected = groupIds.every((id) => selectedIds.has(id));
              const groupSomeSelected = groupIds.some((id) => selectedIds.has(id));
              return (
                <Fragment key={`vendor-${vendor.id}`}>
                  <Table.Tr bg="var(--jurnal-color-surface-hover)">
                    <Table.Td>
                      <Checkbox
                        checked={groupSelected}
                        indeterminate={!groupSelected && groupSomeSelected}
                        aria-label={t('paymentRequests.form.selectVendorBills', {
                          vendor: vendor.name,
                        })}
                        onChange={(event) => toggleBills(groupIds, event.currentTarget.checked)}
                      />
                    </Table.Td>
                    <Table.Td colSpan={5}>
                      <Text size="sm" fw={700}>
                        {vendor.name}
                      </Text>
                    </Table.Td>
                  </Table.Tr>
                  {vendorBills.map((bill) => {
                    const picked = bill.id in values.amounts;
                    const overdue = bill.dueDate !== null && bill.dueDate < today;
                    return (
                      <Table.Tr
                        key={bill.id}
                        bg={picked ? 'var(--mantine-color-blue-0)' : undefined}
                      >
                        <Table.Td>
                          <Checkbox
                            checked={picked}
                            aria-label={t('paymentRequests.form.selectBill', {
                              number: bill.number,
                            })}
                            onChange={(event) =>
                              toggleBills([bill.id], event.currentTarget.checked)
                            }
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
                          <Text
                            size="sm"
                            c={overdue ? 'red.7' : undefined}
                            fw={overdue ? 600 : undefined}
                            style={{ whiteSpace: 'nowrap' }}
                          >
                            {formatDay(bill.dueDate, currentLanguage)}
                          </Text>
                        </Table.Td>
                        <Table.Td>
                          <Badge size="sm" variant="light" color="orange">
                            {bill.statusLabel ||
                              t(`paymentRequests.form.billStatus.${bill.status}`)}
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
                </Fragment>
              );
            })}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </>
  );
};

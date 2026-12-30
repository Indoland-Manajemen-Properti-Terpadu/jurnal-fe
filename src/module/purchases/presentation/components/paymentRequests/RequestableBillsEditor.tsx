import { Fragment } from 'react';
import { NumberInput } from '@/components/NumberInput/NumberInput';
import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';
import { Button, Group, Paper, Table, Text } from '@mantine/core';
import { useTranslation } from '@/i18n';
import { fromMinor, toMinor } from '@/lib/money/money';
import type {
  PaymentRequestErrors,
  PaymentRequestFormValues,
  RequestableBill,
} from '@/module/purchases/domain/paymentRequest';
import { formatAmount, formatDay } from '@/module/purchases/presentation/components/shared/format';

interface RequestableBillsEditorProps {
  bills: RequestableBill[];
  /** The vendors chosen in step one; with more than one, the bills are grouped under them. */
  vendors: { id: string; name: string }[];
  values: PaymentRequestFormValues;
  errors: PaymentRequestErrors;
  showErrors: boolean;
  onChange: (amounts: Record<string, number>) => void;
}

/** Allocate an amount to each chosen bill without changing the bill selection from step one. */
export const RequestableBillsEditor = ({
  bills,
  vendors,
  values,
  errors,
  showErrors,
  onChange,
}: Readonly<RequestableBillsEditorProps>) => {
  const { t, currentLanguage } = useTranslation('purchases');
  const grouped = vendors.length > 1;
  const billRow = (bill: RequestableBill) => {
    const problem = showErrors ? errors.bills[bill.id] : undefined;
    const amount = values.amounts[bill.id] ?? 0;
    const amountMinor = (() => {
      try {
        return toMinor(amount);
      } catch {
        return null;
      }
    })();
    const remainingMinor = (() => {
      try {
        return toMinor(bill.remainingAmount);
      } catch {
        return null;
      }
    })();
    const exceedsRemaining =
      amountMinor !== null && remainingMinor !== null && amountMinor > remainingMinor;
    let error: string | undefined;
    if (exceedsRemaining) {
      error = t('paymentRequests.form.amountOverRemaining', {
        max: formatAmount(bill.remainingAmount),
      });
    } else if (problem === 'amountTooHigh') {
      error = t('paymentRequests.form.amountTooHigh', {
        max: formatAmount(bill.requestable),
      });
    } else if (problem) {
      error = t('paymentRequests.form.amountInvalid');
    }
    return (
      <Table.Tr key={bill.id} style={{ verticalAlign: 'top' }}>
        <Table.Td>
          <Text size="sm" fw={500} pt={7} style={{ whiteSpace: 'nowrap' }}>
            {bill.number}
          </Text>
          {(bill.vendorInvoiceNumber || bill.dueDate) && (
            <Text size="xs" c="dimmed">
              {[
                bill.vendorInvoiceNumber,
                bill.dueDate
                  ? t('paymentRequests.form.dueDateInline', {
                      date: formatDay(bill.dueDate, currentLanguage),
                    })
                  : '',
              ]
                .filter(Boolean)
                .join(' · ')}
            </Text>
          )}
        </Table.Td>
        <Table.Td ta="right">
          <Text size="sm" pt={7} style={{ whiteSpace: 'nowrap' }}>
            {formatAmount(bill.remainingAmount)}
          </Text>
        </Table.Td>
        <Table.Td ta="right">
          <NumberInput
            radius="md"
            w="100%"
            aria-label={t('paymentRequests.form.amountAria', { number: bill.number })}
            value={values.amounts[bill.id]}
            min={0}
            hideControls
            allowNegative={false}
            thousandSeparator="."
            decimalSeparator=","
            decimalScale={2}
            prefix="Rp "
            error={error}
            onChange={(value) =>
              onChange({
                ...values.amounts,
                [bill.id]: typeof value === 'number' ? value : 0,
              })
            }
          />
        </Table.Td>
        <Table.Td ta="right">
          <Text size="sm" pt={7} style={{ whiteSpace: 'nowrap' }}>
            {exceedsRemaining || amountMinor === null || remainingMinor === null ? (
              '—'
            ) : remainingMinor - amountMinor === 0 ? (
              <Text span size="sm" fw={600} c="green.7">
                {t('paymentRequests.form.fullyPaid')}
              </Text>
            ) : (
              formatAmount(Number(fromMinor(remainingMinor - amountMinor)))
            )}
          </Text>
        </Table.Td>
      </Table.Tr>
    );
  };

  /** One vendor: a header with what is asked from it, then its selected bills. */
  const vendorGroup = (vendor: { id: string; name: string }) => {
    const own = bills.filter((bill) => bill.vendorId === vendor.id);
    const asked = own
      .filter((bill) => bill.id in values.amounts)
      .reduce((sum, bill) => sum + Math.round((values.amounts[bill.id] || 0) * 100), 0);
    const missing = showErrors && errors.vendors[vendor.id] === 'noBillForVendor';
    return (
      <Fragment key={vendor.id}>
        <Table.Tr bg="var(--jurnal-color-surface-muted)">
          <Table.Td colSpan={4}>
            <Group justify="space-between" wrap="nowrap">
              <div>
                <Text size="sm" fw={700}>
                  {vendor.name}
                </Text>
                {missing && (
                  <Text size="xs" c="red.7" role="alert">
                    {t('paymentRequests.form.vendorNeedsBill', { name: vendor.name })}
                  </Text>
                )}
              </div>
              {asked > 0 && (
                <Text size="xs" c="dimmed">
                  {t('paymentRequests.form.askedFromVendor')}{' '}
                  <Text span fw={700} c="dark.8">
                    {formatAmount(asked / 100)}
                  </Text>
                </Text>
              )}
            </Group>
          </Table.Td>
        </Table.Tr>
        {own.map(billRow)}
      </Fragment>
    );
  };

  return (
    <>
      <Group justify="space-between" gap="xs" mb="xs">
        <Text size="sm" fw={700}>
          {t('paymentRequests.form.allocationTitle')}
        </Text>
        <Group gap="xs">
          <Button
            variant="subtle"
            size="xs"
            onClick={() =>
              onChange(Object.fromEntries(bills.map((bill) => [bill.id, bill.requestable])))
            }
          >
            {t('paymentRequests.form.payAll')}
          </Button>
          <Button
            variant="subtle"
            size="xs"
            color="gray"
            onClick={() => onChange(Object.fromEntries(bills.map((bill) => [bill.id, 0])))}
          >
            {t('paymentRequests.form.clearAll')}
          </Button>
        </Group>
      </Group>
      <Paper withBorder radius="md" p={0} bg="white" style={{ overflow: 'hidden' }}>
        <Table.ScrollContainer type="native" minWidth={760}>
          <Table
            className={tableClasses.table}
            verticalSpacing="sm"
            horizontalSpacing="md"
            style={{ tableLayout: 'fixed' }}
          >
            <Table.Thead bg="var(--jurnal-color-table-header)">
              <Table.Tr>
                {(
                  [
                    ['bill', '43%'],
                    ['outstanding', '17%'],
                    ['amount', '26%'],
                    ['remainingAfter', '14%'],
                  ] as const
                ).map(([key, width]) => (
                  <Table.Th key={key} w={width} ta={key !== 'bill' ? 'right' : undefined}>
                    <Text size="xs" fw={700} c="dimmed">
                      {t(`paymentRequests.form.col.${key}`)}
                    </Text>
                  </Table.Th>
                ))}
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>{grouped ? vendors.map(vendorGroup) : bills.map(billRow)}</Table.Tbody>
          </Table>
        </Table.ScrollContainer>
      </Paper>
    </>
  );
};

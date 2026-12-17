import { useQueries } from '@tanstack/react-query';
import { Box, Divider, Group, Table, Text } from '@mantine/core';
import { IconBuildingBank, IconCashBanknote } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { fetchContact, type Contact } from '@/module/contacts';
import {
  hasVendorBankAccount,
  type PaymentRequest,
} from '@/module/purchases/domain/paymentRequest';
import { SectionCard } from '@/module/purchases/presentation/components/shared/SectionCard';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';
import tableClasses from '@/module/purchases/presentation/components/shared/Table.module.css';

type ContactBankAccount = Contact['bankAccounts'][number];

interface VendorRow {
  id: string;
  name: string;
}

const vendorsFor = (doc: PaymentRequest): VendorRow[] => {
  if (doc.vendorTotals.length > 0) {
    return doc.vendorTotals
      .map(({ vendorId, vendorName }) => ({
        id: vendorId,
        name:
          vendorName ||
          doc.vendorBankAccounts?.find((entry) => entry.vendorId === vendorId)?.vendorName ||
          '',
      }))
      .filter((vendor) => Boolean(vendor.id));
  }
  if (doc.vendor) return [{ id: doc.vendor.id, name: doc.vendor.name }];

  return [...new Set(doc.items.map((item) => item.vendorId).filter(Boolean))].map((id) => ({
    id,
    name: doc.vendorBankAccounts?.find((entry) => entry.vendorId === id)?.vendorName ?? '',
  }));
};

/** The chosen source account and its latest balance information on the request. */
export const PaymentRequestFundingSourceCard = ({
  accountLabel,
  balance,
  showBalance,
}: Readonly<{
  accountLabel?: string;
  balance?: number | null;
  showBalance: boolean;
}>) => {
  const { t } = useTranslation('purchases');
  const balanceLabel =
    showBalance && balance !== null && balance !== undefined
      ? formatAmount(balance)
      : t('paymentRequests.form.notAvailable');

  return (
    <SectionCard
      icon={IconCashBanknote}
      flush
      title={t('paymentRequests.detail.fundingSourceTitle')}
      subtitle={t('paymentRequests.detail.fundingSourceSubtitle')}
    >
      <Box px="lg" py="md">
        <Text size="sm" c="dimmed" mb={4}>
          {t('paymentRequests.detail.fundingSourceAccount')}
        </Text>
        <Text size="md" fw={700}>
          {accountLabel || t('paymentRequests.form.notAvailable')}
        </Text>
      </Box>
      <Divider />
      <Group justify="space-between" px="lg" py="sm" wrap="nowrap">
        <Text size="sm" c="dimmed">
          {t('paymentRequests.detail.fundingBalance')}
        </Text>
        <Text size="sm" fw={700} ta="right" style={{ fontVariantNumeric: 'tabular-nums' }}>
          {balanceLabel}
        </Text>
      </Group>
    </SectionCard>
  );
};

const accountDisplay = (
  accounts: ContactBankAccount[],
  t: (key: string, values?: Record<string, string | number>) => string
) => {
  const completeAccounts = accounts.filter((account) => hasVendorBankAccount([account]));
  if (completeAccounts.length > 1) {
    return { primary: t('paymentRequests.detail.payeeMultipleAccounts'), secondary: undefined };
  }
  if (completeAccounts.length === 0) {
    return { primary: t('paymentRequests.detail.payeeAccountUnavailable'), secondary: undefined };
  }

  const account = completeAccounts[0];
  return {
    primary: [account.bankName, account.accountNumber].filter(Boolean).join(' · '),
    secondary: t('paymentRequests.form.accountHolder', { name: account.accountHolder }),
  };
};

/** Read-only payment destinations and related bills, grouped by vendor. */
export const PaymentRequestPayeesCard = ({ doc }: Readonly<{ doc: PaymentRequest }>) => {
  const { t } = useTranslation('purchases');
  const vendors = vendorsFor(doc);
  const savedAccounts = vendors.map(
    (vendor) =>
      doc.vendorBankAccounts?.find((entry) => entry.vendorId === vendor.id)?.bankAccounts ?? []
  );
  const hasSavedAccounts = savedAccounts.map((accounts) =>
    accounts.some((account) => hasVendorBankAccount([account]))
  );
  const contacts = useQueries({
    queries: vendors.map((vendor, index) => ({
      queryKey: ['purchase-vendor-bank', vendor.id],
      queryFn: () => fetchContact(vendor.id),
      enabled: vendors.length > 0 && !hasSavedAccounts[index],
      staleTime: 0,
    })),
  });

  return (
    <SectionCard
      icon={IconBuildingBank}
      flush
      title={t('paymentRequests.detail.payeesTitle')}
      subtitle={t('paymentRequests.detail.payeesSubtitle')}
    >
      <Table.ScrollContainer type="native" minWidth={500}>
        <Table className={tableClasses.table} verticalSpacing="sm" horizontalSpacing="lg">
          <Table.Thead bg="var(--jurnal-color-table-header)">
            <Table.Tr>
              <Table.Th>
                <Text size="xs" fw={700} c="dark.7">
                  {doc.kind === 'SALE_RETURN_REFUND'
                    ? t('paymentRequests.issue.customer')
                    : t('paymentRequests.detail.payeeVendor')}
                </Text>
              </Table.Th>
              <Table.Th>
                <Text size="xs" fw={700} c="dark.7">
                  {t('paymentRequests.detail.payeeDestination')}
                </Text>
              </Table.Th>
            </Table.Tr>
          </Table.Thead>
          <Table.Tbody>
            {vendors.length === 0 ? (
              <Table.Tr>
                <Table.Td colSpan={2}>
                  <Text size="sm" c="dimmed">
                    {t('paymentRequests.detail.payeesUnavailable')}
                  </Text>
                </Table.Td>
              </Table.Tr>
            ) : (
              vendors.map((vendor, index) => {
                const query = contacts[index];
                const bankAccounts = hasSavedAccounts[index]
                  ? savedAccounts[index]
                  : (query?.data?.bankAccounts ?? []);
                const account = accountDisplay(bankAccounts, t);
                const bills = doc.items
                  .filter((item) => item.vendorId === vendor.id)
                  .map((item) => item.bill.number)
                  .filter(Boolean);

                return (
                  <Table.Tr key={vendor.id}>
                    <Table.Td>
                      <Text size="sm" fw={700}>
                        {vendor.name ||
                          query?.data?.displayName ||
                          t('paymentRequests.detail.payeeVendorUnavailable')}
                      </Text>
                      {bills.length > 0 && (
                        <Text size="xs" c="dimmed">
                          {bills.join(', ')}
                        </Text>
                      )}
                    </Table.Td>
                    <Table.Td>
                      {!hasSavedAccounts[index] && query?.isPending ? (
                        <Text size="sm" c="dimmed">
                          {t('paymentRequests.form.bankLoading')}
                        </Text>
                      ) : !hasSavedAccounts[index] && query?.isError ? (
                        <Text size="sm" c="dimmed">
                          {t('paymentRequests.detail.payeeAccountUnavailable')}
                        </Text>
                      ) : (
                        <>
                          <Text size="sm" fw={700}>
                            {account.primary}
                          </Text>
                          {account.secondary && (
                            <Text size="xs" c="dimmed">
                              {account.secondary}
                            </Text>
                          )}
                        </>
                      )}
                    </Table.Td>
                  </Table.Tr>
                );
              })
            )}
          </Table.Tbody>
        </Table>
      </Table.ScrollContainer>
    </SectionCard>
  );
};

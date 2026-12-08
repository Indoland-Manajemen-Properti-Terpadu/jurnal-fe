import { useQueries } from '@tanstack/react-query';
import { Alert, Anchor, Divider, Group, Paper, SimpleGrid, Stack, Text } from '@mantine/core';
import { IconAlertCircle, IconInfoCircle } from '@tabler/icons-react';
import { generatePath, Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { fetchContact, type Contact } from '@/module/contacts';
import { hasVendorBankAccount } from '@/module/purchases/domain/paymentRequest';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';
import { routes } from '@/router/routes';

interface VendorOption {
  id: string;
  name: string;
}

type ContactBankAccount = Contact['bankAccounts'][number];

/** Shows complete bank accounts registered on each selected vendor's contact as reference. */
export const PaymentRequestBankInfo = ({
  vendors,
  total,
}: Readonly<{ vendors: VendorOption[]; total: number }>) => {
  const { t } = useTranslation('purchases');
  const contacts = useQueries({
    queries: vendors.map((vendor) => ({
      queryKey: ['purchase-vendor-bank', vendor.id],
      queryFn: () => fetchContact(vendor.id),
      enabled: vendors.length > 0,
      staleTime: 0,
    })),
  });

  const vendorAccounts = vendors.map((vendor, index) => {
    const contact = contacts[index]?.data;
    const accounts = (contact?.bankAccounts ?? []).filter((account) =>
      hasVendorBankAccount([account])
    );
    return { vendor, contact, accounts };
  });
  const missingAccounts = vendorAccounts.filter(
    ({ contact, accounts }) => contact && accounts.length === 0
  );

  const accountCard = (vendor: VendorOption, account: ContactBankAccount, key: string) => (
    <div key={key}>
      <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md" p="md">
        <div>
          <Text size="xs" c="dimmed" mb={4}>
            {t('paymentRequests.form.payeeName')}
          </Text>
          <Text size="sm" fw={700}>
            {vendor.name}
          </Text>
        </div>
        <div>
          <Text size="xs" c="dimmed" mb={4}>
            {t('paymentRequests.form.bank')}
          </Text>
          <Text size="sm" fw={700}>
            {account.bankName}
          </Text>
          {account.branch && (
            <Text size="xs" c="dimmed" mt={4}>
              {account.branch}
            </Text>
          )}
        </div>
        <div>
          <Text size="xs" c="dimmed" mb={4}>
            {t('paymentRequests.form.accountNumber')}
          </Text>
          <Text size="sm" fw={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
            {account.accountNumber}
          </Text>
          {account.accountHolder && (
            <Text size="xs" c="dimmed" mt={4}>
              {t('paymentRequests.form.accountHolder', { name: account.accountHolder })}
            </Text>
          )}
        </div>
      </SimpleGrid>
      <Divider />
    </div>
  );

  return (
    <Paper withBorder radius="md" p={0} style={{ overflow: 'hidden' }}>
      <Stack gap={0}>
        <Text size="xs" fw={700} c="dimmed" px="md" py="xs" bg="gray.0">
          {t('paymentRequests.form.paidToHeading')}
        </Text>
        <Divider />

        {vendors.length === 0 ? (
          <Alert
            color="blue"
            variant="light"
            radius="md"
            m="md"
            icon={<IconInfoCircle size={16} />}
          >
            {t('paymentRequests.form.bankSelectVendorHint')}
          </Alert>
        ) : (
          <>
            {contacts.some((query) => query.isPending) && (
              <Text size="sm" c="dimmed" p="md">
                {t('paymentRequests.form.bankLoading')}
              </Text>
            )}
            {contacts.some((query) => query.isError) && (
              <Alert
                m="md"
                color="orange"
                variant="light"
                radius="md"
                icon={<IconAlertCircle size={16} />}
              >
                {t('paymentRequests.form.bankLoadFailed')}
              </Alert>
            )}

            {vendorAccounts.map(({ vendor, accounts }) =>
              accounts.length > 0 ? (
                <Stack key={vendor.id} gap={0}>
                  {accounts.map((account, index) =>
                    accountCard(vendor, account, `${vendor.id}-${account.accountNumber}-${index}`)
                  )}
                </Stack>
              ) : null
            )}

            {missingAccounts.length > 0 && (
              <Alert
                m="md"
                color="orange"
                variant="light"
                radius="md"
                icon={<IconAlertCircle size={16} />}
              >
                <Stack gap="xs">
                  <Text size="sm">{t('paymentRequests.form.bankMissingHint')}</Text>
                  {missingAccounts.map(({ vendor }) => (
                    <Anchor
                      key={vendor.id}
                      component={Link}
                      target="_blank"
                      rel="noreferrer"
                      to={generatePath(routes.contacts.detail, { idAccount: vendor.id })}
                      size="sm"
                      fw={600}
                    >
                      {vendor.name || t('paymentRequests.form.vendor')}
                    </Anchor>
                  ))}
                </Stack>
              </Alert>
            )}
          </>
        )}
        <Group justify="space-between" px="md" py="xs" bg="gray.0" wrap="nowrap">
          <Text size="xs" c="dimmed">
            {t('paymentRequests.form.total')}
          </Text>
          <Text size="sm" fw={700} style={{ fontVariantNumeric: 'tabular-nums' }}>
            {formatAmount(total, 2)}
          </Text>
        </Group>
      </Stack>
    </Paper>
  );
};

import { useQueries } from '@tanstack/react-query';
import { Alert, Anchor, Group, Paper, SimpleGrid, Stack, Text } from '@mantine/core';
import { IconAlertCircle, IconBuildingBank, IconInfoCircle } from '@tabler/icons-react';
import { generatePath, Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import { fetchContact, type Contact } from '@/module/contacts';
import { hasVendorBankAccount } from '@/module/purchases/domain/paymentRequest';
import { routes } from '@/router/routes';

interface VendorOption {
  id: string;
  name: string;
}

type ContactBankAccount = Contact['bankAccounts'][number];

/** Shows complete bank accounts registered on each selected vendor's contact as reference. */
export const PaymentRequestBankInfo = ({ vendors }: Readonly<{ vendors: VendorOption[] }>) => {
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

  const accountCard = (account: ContactBankAccount, key: string) => (
    <Paper key={key} withBorder radius="md" p="sm">
      <Stack gap={4}>
        <Group gap="xs" wrap="wrap">
          <Text size="sm" fw={700}>
            {account.bankName}
          </Text>
          {account.branch && (
            <Text size="xs" c="dimmed">
              {account.branch}
            </Text>
          )}
        </Group>
        <Text size="sm" fw={600} style={{ fontVariantNumeric: 'tabular-nums' }}>
          {account.accountNumber}
        </Text>
        <Text size="xs" c="dimmed">
          {t('paymentRequests.form.accountHolder', { name: account.accountHolder })}
        </Text>
      </Stack>
    </Paper>
  );

  return (
    <Stack gap="sm">
      <Group gap="sm" wrap="nowrap" align="flex-start">
        <IconBuildingBank size={20} stroke={1.8} color="var(--mantine-color-primary-7)" />
        <div>
          <Text size="sm" fw={700}>
            {t('paymentRequests.form.bankTitle')}
          </Text>
          <Text size="xs" c="dimmed">
            {t('paymentRequests.form.bankSubtitle')}
          </Text>
        </div>
      </Group>

      {vendors.length === 0 ? (
        <Alert color="blue" variant="light" radius="md" icon={<IconInfoCircle size={16} />}>
          {t('paymentRequests.form.bankSelectVendorHint')}
        </Alert>
      ) : (
        <>
          {contacts.some((query) => query.isPending) && (
            <Text size="sm" c="dimmed">
              {t('paymentRequests.form.bankLoading')}
            </Text>
          )}
          {contacts.some((query) => query.isError) && (
            <Alert color="orange" variant="light" radius="md" icon={<IconAlertCircle size={16} />}>
              {t('paymentRequests.form.bankLoadFailed')}
            </Alert>
          )}

          {vendorAccounts.map(({ vendor, accounts }) =>
            accounts.length > 0 ? (
              <Stack key={vendor.id} gap="xs">
                {vendors.length > 1 && (
                  <Text size="sm" fw={600}>
                    {vendor.name}
                  </Text>
                )}
                <SimpleGrid cols={{ base: 1, sm: Math.min(accounts.length, 2) }} spacing="sm">
                  {accounts.map((account, index) =>
                    accountCard(account, `${vendor.id}-${account.accountNumber}-${index}`)
                  )}
                </SimpleGrid>
              </Stack>
            ) : null
          )}

          {missingAccounts.length > 0 && (
            <Alert color="orange" variant="light" radius="md" icon={<IconAlertCircle size={16} />}>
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
    </Stack>
  );
};

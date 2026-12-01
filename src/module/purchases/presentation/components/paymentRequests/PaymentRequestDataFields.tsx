import { useQueries } from '@tanstack/react-query';
import {
  Alert,
  Box,
  Divider,
  Grid,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
} from '@mantine/core';
import { IconInfoCircle } from '@tabler/icons-react';
import { useTranslation } from '@/i18n';
import { fetchContact } from '@/module/contacts';
import { hasVendorBankAccount } from '@/module/purchases/domain/paymentRequest';
import type { Attachment } from '@/module/purchases/domain/purchaseCommon';
import { PaymentRequestProformaFiles } from '@/module/purchases/presentation/components/paymentRequests/PaymentRequestProformaFiles';
import { formatAmount } from '@/module/purchases/presentation/components/shared/format';

interface PayeeVendor {
  id: string;
  name: string;
}

interface PaymentRequestDataFieldsProps {
  vendors: PayeeVendor[];
  total: number;
  isAdvance: boolean;
  attachments: Attachment[];
  files: File[];
  memo: string;
  showErrors: boolean;
  onFilesChange: (files: File[]) => void;
  onMemoChange: (memo: string) => void;
}

export const PaymentRequestDataFields = ({
  vendors,
  total,
  isAdvance,
  attachments,
  files,
  memo,
  showErrors,
  onFilesChange,
  onMemoChange,
}: Readonly<PaymentRequestDataFieldsProps>) => {
  const { t } = useTranslation('purchases');
  const contacts = useQueries({
    queries: vendors.map((vendor) => ({
      queryKey: ['purchase-vendor-bank', vendor.id],
      queryFn: () => fetchContact(vendor.id),
      enabled: Boolean(vendor.id),
      staleTime: 5 * 60 * 1000,
    })),
  });

  return (
    <>
      <Grid gutter="md">
        <Grid.Col span={12}>
          <Paper withBorder radius="md" p="md">
            <Text size="xs" fw={700} tt="uppercase" c="dimmed" mb="sm">
              {t('paymentRequests.form.payee')}
            </Text>
            <Stack gap="sm">
              {vendors.map((vendor, index) => {
                const contact = contacts[index]?.data;
                const bank = (contact?.bankAccounts ?? []).find((account) =>
                  hasVendorBankAccount([account])
                );
                return (
                  <div key={vendor.id}>
                    <SimpleGrid cols={{ base: 1, sm: 3 }} spacing="md" mt={4}>
                      <Box>
                        <Text size="xs" c="dimmed">
                          {t('paymentRequests.form.vendor')}
                        </Text>
                        <Text size="sm" fw={600}>
                          {contact?.displayName || vendor.name}
                        </Text>
                      </Box>
                      <Box>
                        <Text size="xs" c="dimmed">
                          {t('paymentRequests.form.bank')}
                        </Text>
                        <Text size="sm" fw={600}>
                          {bank?.bankName ||
                            (contacts[index]?.isLoading
                              ? t('paymentRequests.form.bankLoading')
                              : t('paymentRequests.form.bankMissing'))}
                        </Text>
                        {bank?.branch && (
                          <Text size="xs" c="dimmed">
                            {bank.branch}
                          </Text>
                        )}
                      </Box>
                      <Box>
                        <Text size="xs" c="dimmed">
                          {t('paymentRequests.form.accountNumber')}
                        </Text>
                        <Text size="sm" fw={600}>
                          {bank?.accountNumber || '—'}
                        </Text>
                        {bank && (
                          <Text size="xs" c="dimmed">
                            {t('paymentRequests.form.accountHolder', {
                              name: bank.accountHolder,
                            })}
                          </Text>
                        )}
                      </Box>
                    </SimpleGrid>
                  </div>
                );
              })}
              <Divider />
              <Group justify="space-between" wrap="nowrap" bg="gray.0" p="sm" mx="-md" mb="-md">
                <Text size="sm" fw={600}>
                  {t('paymentRequests.form.total')}
                </Text>
                <Text size="sm" fw={700} c="primary.8">
                  {formatAmount(total)}
                </Text>
              </Group>
            </Stack>
          </Paper>
        </Grid.Col>
        <Grid.Col span={12}>
          <Textarea
            radius="md"
            label={t('paymentRequests.form.note')}
            placeholder={t('paymentRequests.form.notePlaceholder')}
            value={memo}
            minRows={3}
            autosize
            maxLength={500}
            onChange={(event) => onMemoChange(event.currentTarget.value)}
          />
        </Grid.Col>
        <Grid.Col span={12}>
          <PaymentRequestProformaFiles
            attachments={attachments}
            files={files}
            onChange={onFilesChange}
            required={isAdvance}
            titleKey={
              isAdvance
                ? 'paymentRequests.form.proformaTitle'
                : 'paymentRequests.form.supportingFilesTitle'
            }
            hintKey={
              isAdvance
                ? 'paymentRequests.form.proformaHint'
                : 'paymentRequests.form.supportingFilesHint'
            }
          />
        </Grid.Col>
      </Grid>
      <Alert color="blue" variant="light" radius="md" icon={<IconInfoCircle size={16} />}>
        {t('paymentRequests.form.approvalNote')}
      </Alert>
      {showErrors && (
        <Text size="xs" c="red" mt="sm" role="alert">
          {t('paymentRequests.form.fixErrors')}
        </Text>
      )}
    </>
  );
};

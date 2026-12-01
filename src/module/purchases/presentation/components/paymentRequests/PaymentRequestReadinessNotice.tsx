import { Alert, Anchor, Group, Stack, Text } from '@mantine/core';
import { IconAlertCircle, IconInfoCircle } from '@tabler/icons-react';
import { generatePath, Link } from 'react-router-dom';
import { useTranslation } from '@/i18n';
import type { PaymentRequestReadiness } from '@/module/purchases/presentation/hooks/usePaymentRequestReadiness';
import { routes } from '@/router/routes';

export const PaymentRequestReadinessNotice = ({
  readiness,
}: Readonly<{ readiness: PaymentRequestReadiness }>) => {
  const { t } = useTranslation('purchases');
  const hasBlockingIssue =
    readiness.missingProforma || readiness.missingVendors.length > 0 || readiness.bankCheckFailed;

  if (!hasBlockingIssue && !readiness.bankCheckPending) return null;

  if (!hasBlockingIssue) {
    return (
      <Alert
        color="blue"
        variant="light"
        radius="md"
        icon={<IconInfoCircle size={18} />}
        title={t('paymentRequests.detail.bankCheckPendingTitle')}
      >
        {t('paymentRequests.detail.bankCheckPending')}
      </Alert>
    );
  }

  return (
    <Alert
      color="orange"
      variant="light"
      radius="md"
      icon={<IconAlertCircle size={18} />}
      title={t('paymentRequests.detail.actionRequiredTitle')}
    >
      <Stack gap="sm">
        {readiness.missingProforma && (
          <Stack gap={2}>
            <Text size="sm" fw={600}>
              {t('paymentRequests.detail.proformaRequired')}
            </Text>
            <Text size="sm">{t('paymentRequests.detail.proformaUploadHint')}</Text>
          </Stack>
        )}
        {readiness.missingVendors.length > 0 && (
          <Stack gap="xs">
            <Text size="sm">{t('paymentRequests.detail.bankMissingInstructions')}</Text>
            <Group gap="md" wrap="wrap">
              {readiness.missingVendors.map((vendor) => (
                <Anchor
                  key={vendor.id}
                  component={Link}
                  target="_blank"
                  rel="noreferrer"
                  to={generatePath(routes.contacts.detail, { idAccount: vendor.id })}
                  size="sm"
                  fw={600}
                >
                  {t('paymentRequests.detail.bankMissingVendorAction', {
                    vendor: vendor.displayName,
                  })}
                </Anchor>
              ))}
            </Group>
          </Stack>
        )}
        {readiness.bankCheckFailed && (
          <Text size="sm">{t('paymentRequests.detail.bankCheckFailed')}</Text>
        )}
        {readiness.bankCheckPending && !readiness.bankCheckFailed && (
          <Text size="sm">{t('paymentRequests.detail.bankCheckPending')}</Text>
        )}
      </Stack>
    </Alert>
  );
};

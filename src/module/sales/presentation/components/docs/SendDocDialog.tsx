import { useState } from 'react';
import {
  Alert,
  Button,
  Box,
  Group,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { IconSend } from '@tabler/icons-react';
import { ModalFrame } from '@/components/Modals/ModalFrame';
import { useTranslation } from '@/i18n';
import {
  DOC_MAX_EMAILS,
  DOC_MAX_MESSAGE,
  saleDocPayable,
} from '@/module/sales/domain/saleDocument';
import type { SaleOrder } from '@/module/sales/domain/saleOrder';
import { formatDate } from '@/module/sales/domain/saleFormat';
import { validateReminderEmail } from '@/module/sales/domain/reminderEmail';
import type { SendDocInput } from '@/module/sales/infrastructure/saleDocPayloads';
import { formatMoneyAt } from '@/utils/formatMoney';
import { OrderSendPreview } from '../orders/OrderSendPreview';

interface SendDocDialogProps {
  ns: 'salesOrders';
  opened: boolean;
  doc: SaleOrder | null;
  /** The document was already sent; only its email goes out again. */
  resend: boolean;
  loading?: boolean;
  emailFailure?: string | null;
  statusChangedAfterEmailFailure?: boolean;
  onClose: () => void;
  onSubmit: (input: SendDocInput) => void;
}

const parseEmails = (value: string): string[] =>
  value
    .split(/[,;\n]+/)
    .map((email) => email.trim())
    .filter(Boolean);

/** Send or resend an order with its details and generated PDF visible in the same dialog. */
export function SendDocDialog({
  ns,
  opened,
  doc,
  resend,
  loading,
  emailFailure,
  statusChangedAfterEmailFailure = false,
  onClose,
  onSubmit,
}: Readonly<SendDocDialogProps>) {
  const { t } = useTranslation(ns);
  const [emailText, setEmailText] = useState(() => {
    const emails = doc ? (doc.emails.length ? doc.emails : (doc.customer?.emails ?? [])) : [];
    return emails.join(', ');
  });
  const [message, setMessage] = useState('');

  if (!opened || !doc) return null;

  const emails = parseEmails(emailText);
  const tooMany = emails.length > DOC_MAX_EMAILS;
  const issue =
    emails.map(validateReminderEmail).find(Boolean) ??
    (resend && emails.length === 0 ? 'missing' : null);
  const emailError = issue
    ? t(`send.emailError.${issue}`)
    : tooMany
      ? t('send.emailTooMany')
      : undefined;
  const canSubmit = !loading && !emailError;
  const submitLabel = resend
    ? t('send.resendSubmit')
    : emails.length
      ? t('send.submitWithEmail')
      : t('send.submitNoEmail');
  const customerEmail = (doc.emails.length ? doc.emails : (doc.customer?.emails ?? [])).join(', ');
  const emailDescription = customerEmail
    ? t('send.recipientHelp', { email: customerEmail })
    : t('send.recipientNoSaved');

  const summary = (
    <SimpleGrid cols={2} spacing="md">
      <Box>
        <Text size="sm" c="dimmed">
          {t('send.orderNumber')}
        </Text>
        <Text size="md" fw={600}>
          {doc.transactionNumber}
        </Text>
      </Box>
      <Box>
        <Text size="sm" c="dimmed">
          {t('detail.customer')}
        </Text>
        <Text size="md" fw={600}>
          {doc.customer?.displayName || '—'}
        </Text>
      </Box>
      <Box>
        <Text size="sm" c="dimmed">
          {t('send.targetDate')}
        </Text>
        <Text size="md" fw={600}>
          {formatDate(doc.targetDate)}
        </Text>
      </Box>
      <Box>
        <Text size="sm" c="dimmed">
          {t('send.total')}
        </Text>
        <Text size="md" fw={600}>
          {formatMoneyAt(saleDocPayable(doc), 2)}
        </Text>
      </Box>
    </SimpleGrid>
  );

  return (
    <ModalFrame
      opened={opened}
      onClose={onClose}
      size="min(1200px, 96vw)"
      scrollBody
      title={
        <Group gap="sm" wrap="nowrap">
          <Box
            bg="blue.0"
            c="primary"
            w={40}
            h={40}
            style={{
              display: 'grid',
              placeItems: 'center',
              borderRadius: 'var(--mantine-radius-sm)',
            }}
          >
            <IconSend size={20} />
          </Box>
          <Stack gap={2}>
            <Text fw={700}>{t(resend ? 'send.resendTitle' : 'send.title')}</Text>
            <Text size="sm" c="dimmed" fw={400}>
              {t(resend ? 'send.resendIntro' : 'send.intro')}
            </Text>
          </Stack>
        </Group>
      }
      footer={
        <>
          <Button variant="default" onClick={onClose} disabled={loading}>
            {statusChangedAfterEmailFailure ? t('send.close') : t('send.cancel')}
          </Button>
          {!statusChangedAfterEmailFailure && (
            <Button
              leftSection={<IconSend size={16} />}
              loading={loading}
              disabled={!canSubmit}
              onClick={() => onSubmit({ emails, message: message.trim() })}
            >
              {submitLabel}
            </Button>
          )}
        </>
      }
    >
      <SimpleGrid cols={{ base: 1, md: 2 }} spacing="xl">
        <Stack gap="lg">
          {summary}
          {emailFailure && (
            <Alert color="orange" title={t('send.emailFailureTitle')}>
              {emailFailure}
            </Alert>
          )}
          <TextInput
            type="email"
            multiple
            label={t('send.recipient')}
            description={emailDescription}
            placeholder={t('send.recipientPlaceholder')}
            required={resend}
            value={emailText}
            onChange={(event) => setEmailText(event.currentTarget.value)}
            error={emailError}
          />
          <Textarea
            label={t('send.messageLabel')}
            placeholder={t('send.messagePlaceholder')}
            value={message}
            onChange={(event) => setMessage(event.currentTarget.value)}
            maxLength={DOC_MAX_MESSAGE}
            minRows={3}
            maxRows={6}
            autosize
          />
        </Stack>
        <OrderSendPreview order={doc} />
      </SimpleGrid>
    </ModalFrame>
  );
}

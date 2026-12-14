import { useState } from 'react';
import {
  Alert,
  Box,
  Button,
  Group,
  Paper,
  SimpleGrid,
  Stack,
  Text,
  Textarea,
  TextInput,
} from '@mantine/core';
import { IconDownload, IconInfoCircle, IconSend } from '@tabler/icons-react';
import { ModalFrame } from '@/components/Modals/ModalFrame';
import { useTranslation } from '@/i18n';
import { DOC_MAX_MESSAGE, saleDocPayable } from '@/module/sales/domain/saleDocument';
import type { SaleQuote } from '@/module/sales/domain/saleQuote';
import { quoteFilename } from '@/module/sales/domain/saleDocFormat';
import { formatDate } from '@/module/sales/domain/saleFormat';
import { validateReminderEmail } from '@/module/sales/domain/reminderEmail';
import type { SendQuoteResult } from '@/module/sales/infrastructure/saleQuoteApi';
import type { SendDocInput } from '@/module/sales/infrastructure/saleDocPayloads';
import { formatMoneyAt } from '@/utils/formatMoney';
import { useDownloadQuotePdf } from '../../hooks/useQuoteMutations';
import { QuoteSendPreview } from './QuoteSendPreview';

export function QuoteSendDialog({
  quote,
  resend,
  loading,
  onClose,
  onSubmit,
}: Readonly<{
  quote: SaleQuote;
  resend: boolean;
  loading?: boolean;
  onClose: () => void;
  onSubmit: (input: SendDocInput) => Promise<SendQuoteResult>;
}>) {
  const { t } = useTranslation('salesQuotes');
  const [email, setEmail] = useState(() => quote.emails[0] || quote.customer?.emails[0] || '');
  const [message, setMessage] = useState(() =>
    t('send.defaultMessage', {
      customer: quote.customer?.displayName || t('detail.customer'),
      number: quote.transactionNumber,
      amount: formatMoneyAt(saleDocPayable(quote), 2),
      validUntil: formatDate(quote.validUntil),
    })
  );
  const [sendResult, setSendResult] = useState<SendQuoteResult | null>(null);
  const pdfMutation = useDownloadQuotePdf();
  const normalizedEmail = email.trim();
  const emailIssue = validateReminderEmail(normalizedEmail);
  const emailError = emailIssue ? t(`send.emailError.${emailIssue}`) : undefined;
  const canSend = !emailIssue && Boolean(message.trim()) && !loading;
  const summaryQuote = sendResult?.quote ?? quote;
  const summary = (
    <SimpleGrid cols={2} spacing="xs">
      <Box>
        <Text size="xs" c="dimmed">
          {t('send.quoteNumber')}
        </Text>
        <Text size="sm" fw={600}>
          {summaryQuote.transactionNumber}
        </Text>
      </Box>
      <Box>
        <Text size="xs" c="dimmed">
          {t('detail.customer')}
        </Text>
        <Text size="sm" fw={600}>
          {summaryQuote.customer?.displayName || '—'}
        </Text>
      </Box>
      <Box>
        <Text size="xs" c="dimmed">
          {t('detail.validUntil')}
        </Text>
        <Text size="sm" fw={600}>
          {formatDate(summaryQuote.validUntil)}
        </Text>
      </Box>
      <Box>
        <Text size="xs" c="dimmed">
          {t('detail.total')}
        </Text>
        <Text size="sm" fw={600}>
          {formatMoneyAt(summaryQuote.total, 2)}
        </Text>
      </Box>
    </SimpleGrid>
  );

  const submit = async () => {
    try {
      const result = await onSubmit({ emails: [normalizedEmail], message: message.trim() });
      if (!result.emailSent && !resend) setSendResult(result);
      else onClose();
    } catch {
      // The mutation already shows its error; keep the dialog open so the user can retry.
    }
  };

  return (
    <ModalFrame
      opened
      onClose={onClose}
      size="min(1000px, 94vw)"
      title={
        sendResult ? (
          t('send.dialogTitle')
        ) : (
          <Group gap="xs">
            <IconSend size={18} />
            {t(resend ? 'send.resendTitle' : 'send.dialogTitle', {
              number: quote.transactionNumber,
            })}
          </Group>
        )
      }
      description={sendResult ? undefined : t(resend ? 'send.resendIntro' : 'send.composeHelp')}
      footer={
        sendResult ? undefined : (
          <>
            <Button variant="default" onClick={onClose} disabled={loading}>
              {t('send.cancel')}
            </Button>
            <Button
              leftSection={<IconSend size={16} />}
              loading={loading}
              disabled={!canSend}
              onClick={submit}
            >
              {t(resend ? 'send.resendSubmit' : 'send.submitWithEmail')}
            </Button>
          </>
        )
      }
    >
      {sendResult ? (
        <Stack gap="md">
          <Group gap="xs" align="flex-start" wrap="nowrap">
            <IconInfoCircle size={18} color="var(--mantine-color-blue-6)" />
            <Text size="sm" c="dimmed">
              {t('send.lockWarning')}
            </Text>
          </Group>
          {summary}
          <Alert color="orange" variant="light" title={t('send.emailFailedTitle')}>
            {t('send.emailFailedBody', {
              email: sendResult.emailRecipients[0] || normalizedEmail,
            })}
          </Alert>
        </Stack>
      ) : (
        <SimpleGrid cols={{ base: 1, sm: 2 }} spacing="md">
          <Stack gap="md">
            {!resend && (
              <Group gap="xs" align="flex-start" wrap="nowrap">
                <IconInfoCircle size={18} color="var(--mantine-color-blue-6)" />
                <Text size="sm" c="dimmed">
                  {t('send.lockWarning')}
                </Text>
              </Group>
            )}
            {summary}
            <TextInput
              type="email"
              label={t('send.recipient')}
              description={t('send.recipientHelp')}
              placeholder={t('send.recipientPlaceholder')}
              required
              value={email}
              onChange={(event) => setEmail(event.currentTarget.value)}
              error={emailError}
            />
            <Textarea
              label={t('send.messageLabel')}
              placeholder={t('send.messagePlaceholder')}
              value={message}
              onChange={(event) => setMessage(event.currentTarget.value)}
              maxLength={DOC_MAX_MESSAGE}
              minRows={8}
              maxRows={12}
              autosize
              required
            />
          </Stack>
          <Stack gap="xs">
            <Group justify="space-between">
              <Text size="sm" fw={600}>
                {t('send.attachment')}
              </Text>
              <Button
                size="compact-xs"
                variant="subtle"
                leftSection={<IconDownload size={14} />}
                loading={pdfMutation.isPending}
                onClick={() =>
                  pdfMutation.mutate({
                    id: quote.id,
                    filename: quoteFilename(quote.transactionNumber),
                  })
                }
              >
                {t('send.download')}
              </Button>
            </Group>
            <Text size="xs" c="dimmed">
              {quoteFilename(quote.transactionNumber)}
            </Text>
            <Paper withBorder radius="sm" bg="gray.0" h={370} style={{ overflow: 'hidden' }}>
              <QuoteSendPreview quote={quote} />
            </Paper>
            <Text size="xs" c="dimmed">
              {t('send.previewHint')}
            </Text>
          </Stack>
        </SimpleGrid>
      )}
    </ModalFrame>
  );
}

import { Grid, Stack, Text, Textarea } from '@mantine/core';
import { useTranslation } from '@/i18n';
import type { Attachment } from '@/module/purchases/domain/purchaseCommon';
import { PaymentRequestBankInfo } from '@/module/purchases/presentation/components/paymentRequests/PaymentRequestBankInfo';
import { PaymentRequestProformaFiles } from '@/module/purchases/presentation/components/paymentRequests/PaymentRequestProformaFiles';

interface VendorOption {
  id: string;
  name: string;
}

interface PaymentRequestSupportingDetailsProps {
  isAdvance: boolean;
  vendors: VendorOption[];
  attachments: Attachment[];
  files: File[];
  memo: string;
  showErrors: boolean;
  hasErrors: boolean;
  onFilesChange: (files: File[]) => void;
  onMemoChange: (memo: string) => void;
}

/** Collects the destination account reference, supporting files and note before saving a request. */
export const PaymentRequestSupportingDetails = ({
  isAdvance,
  vendors,
  attachments,
  files,
  memo,
  showErrors,
  hasErrors,
  onFilesChange,
  onMemoChange,
}: Readonly<PaymentRequestSupportingDetailsProps>) => {
  const { t } = useTranslation('purchases');

  return (
    <Stack gap="lg">
      <PaymentRequestBankInfo vendors={vendors} />
      <Grid gutter="md">
        <Grid.Col span={12}>
          <PaymentRequestProformaFiles
            attachments={attachments}
            files={files}
            onChange={onFilesChange}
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
            removeLabelKey={
              isAdvance
                ? 'paymentRequests.form.removeProforma'
                : 'paymentRequests.form.removeAttachment'
            }
            required={isAdvance}
          />
        </Grid.Col>
        <Grid.Col span={12}>
          <Textarea
            radius="md"
            label={t('paymentRequests.form.noteLabel')}
            description={t('paymentRequests.form.noteHint')}
            value={memo}
            minRows={3}
            autosize
            maxLength={500}
            onChange={(event) => onMemoChange(event.currentTarget.value)}
          />
        </Grid.Col>
      </Grid>
      {showErrors && hasErrors && (
        <Text size="xs" c="red" mt="sm" role="alert">
          {t('paymentRequests.form.fixErrors')}
        </Text>
      )}
    </Stack>
  );
};

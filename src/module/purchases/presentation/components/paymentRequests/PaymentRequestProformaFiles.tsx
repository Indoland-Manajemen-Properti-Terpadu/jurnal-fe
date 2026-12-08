import { ActionIcon, Anchor, Group, Paper, Stack, Text } from '@mantine/core';
import type { FileRejection } from '@mantine/dropzone';
import { notifications } from '@mantine/notifications';
import { IconPaperclip, IconTrash } from '@tabler/icons-react';
import CustomDropzone from '@/components/Dropzone/CustomDropzone';
import { useTranslation } from '@/i18n';
import type { Attachment } from '@/module/purchases/domain/purchaseCommon';

const MAX_FILES = 5;
const MAX_BYTES = 5 * 1024 * 1024;
const ACCEPTED_FILE_TYPES = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'image/*',
];

interface PaymentRequestProformaFilesProps {
  attachments: Attachment[];
  files: File[];
  onChange: (files: File[]) => void;
  error?: string;
  required?: boolean;
  titleKey?: string;
  hintKey?: string;
  removeLabelKey?: string;
}

/** Supporting files are included on create or uploaded to an existing draft before submission. */
export const PaymentRequestProformaFiles = ({
  attachments,
  files,
  onChange,
  error,
  required = false,
  titleKey = 'paymentRequests.form.supportingFilesTitle',
  hintKey = 'paymentRequests.form.supportingFilesHint',
  removeLabelKey = 'paymentRequests.form.removeProforma',
}: Readonly<PaymentRequestProformaFilesProps>) => {
  const { t } = useTranslation('purchases');

  const addFiles = (selected: File[]) => {
    const unique = selected.filter(
      (file) =>
        !attachments.some((attachment) => attachment.name === file.name) &&
        !files.some((item) => item.name === file.name)
    );
    if (attachments.length + files.length + unique.length > MAX_FILES) {
      notifications.show({
        color: 'orange',
        message: t('attachments.tooMany', { max: MAX_FILES }),
      });
      return;
    }
    if (unique.some((file) => file.size > MAX_BYTES)) {
      notifications.show({ color: 'orange', message: t('attachments.tooLarge') });
      return;
    }
    onChange([...files, ...unique]);
  };
  const rejectFiles = (rejections: FileRejection[]) => {
    const tooLarge = rejections.some((rejection) =>
      rejection.errors.some((issue) => issue.code === 'file-too-large')
    );
    notifications.show({
      color: 'orange',
      message: tooLarge ? t('attachments.tooLarge') : t('attachments.invalidType'),
    });
  };

  return (
    <Stack gap="xs">
      <CustomDropzone
        title={t(titleKey)}
        required={required}
        description={t('paymentRequests.form.dropFilesTitle')}
        subDescription={t('paymentRequests.form.dropFilesDescription')}
        accept={ACCEPTED_FILE_TYPES}
        maxSize={MAX_BYTES}
        disabled={attachments.length + files.length >= MAX_FILES}
        showUploadedFiles={false}
        handleDrop={addFiles}
        onReject={rejectFiles}
        aria-label={t(titleKey)}
      />
      <Text size="xs" c="dimmed">
        {t(hintKey)}
      </Text>
      {attachments.map((attachment) => (
        <Paper key={attachment.id} withBorder radius="md" p="sm">
          <Group gap="xs" wrap="nowrap">
            <IconPaperclip size={16} />
            <Anchor href={attachment.url} target="_blank" rel="noreferrer" size="sm" truncate>
              {attachment.name}
            </Anchor>
          </Group>
        </Paper>
      ))}
      {files.map((file) => (
        <Paper key={`${file.name}-${file.lastModified}`} withBorder radius="md" p="sm">
          <Group justify="space-between" wrap="nowrap">
            <Text size="sm" truncate>
              {file.name}
            </Text>
            <ActionIcon
              aria-label={t(removeLabelKey, { name: file.name })}
              variant="subtle"
              color="red"
              onClick={() => onChange(files.filter((item) => item !== file))}
            >
              <IconTrash size={16} />
            </ActionIcon>
          </Group>
        </Paper>
      ))}
      {error && (
        <Text size="xs" c="red" role="alert">
          {error}
        </Text>
      )}
    </Stack>
  );
};
